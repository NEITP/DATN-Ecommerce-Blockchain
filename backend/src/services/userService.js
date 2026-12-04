'use strict';

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const db = require('../models');
const emailService = require('./emailService');
const { signAccessToken } = require('../utils/jwt');
const { serializeUser } = require('../utils/serializer');
const { parsePagination, cleanKeyword } = require('../utils/pagination');
const { verifyFirebaseIdToken, isFirebaseConfigured } = require('../config/firebase');
const { ROLES, ADMIN_ROLES, USER_STATUS, TOKEN_TTL_MS } = require('../utils/constants');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getBcryptRounds() {
  const parsed = Number.parseInt(process.env.BCRYPT_ROUNDS || '10', 10);
  return Number.isFinite(parsed) && parsed >= 8 && parsed <= 14 ? parsed : 10;
}

async function hashPassword(password) {
  return bcrypt.hash(String(password), getBcryptRounds());
}

function generateSecureToken() {
  return crypto.randomBytes(32).toString('hex');
}

function timingSafeTokenEquals(a, b) {
  if (!a || !b || typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function buildVerifyEmailUrl(token, userId) {
  const baseUrl = (process.env.URL_REACT || 'http://localhost:5000').replace(/\/+$/, '');
  return `${baseUrl}/verify-email?token=${encodeURIComponent(token)}&userId=${encodeURIComponent(userId)}`;
}

function buildForgotPasswordUrl(token, userId) {
  const baseUrl = (process.env.URL_REACT || 'http://localhost:5000').replace(/\/+$/, '');
  return `${baseUrl}/verify-forgotpassword?token=${encodeURIComponent(token)}&userId=${encodeURIComponent(userId)}`;
}

async function handleCreateNewUser(data, actorUser = null) {
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  const password = typeof data.password === 'string' ? data.password : '';
  const lastName = typeof data.lastName === 'string' ? data.lastName.trim() : '';

  if (!email || !password || !lastName) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Missing required parameters (email, password, lastName)!',
    };
  }

  if (!EMAIL_REGEX.test(email)) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Invalid email format!',
    };
  }

  if (password.length < 6) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Password must be at least 6 characters long!',
    };
  }

  const existing = await db.User.findOne({ where: { email }, raw: true });
  if (existing) {
    return {
      httpStatus: 409,
      errCode: 1,
      errMessage: 'Your email is already in use, please try another email!',
    };
  }

  // Strictly enforce R2 for public registration; only Super Admin (R1) can assign custom roles
  const allowedRoles = Object.values(ROLES);
  const assignedRole =
    actorUser && actorUser.roleId === ROLES.ADMIN && data.roleId && allowedRoles.includes(data.roleId)
      ? data.roleId
      : ROLES.CUSTOMER;

  const hashedPassword = await hashPassword(password);

  const created = await db.User.create({
    email,
    password: hashedPassword,
    firstName: data.firstName ? String(data.firstName).trim() : '',
    lastName,
    address: data.address ? String(data.address).trim() : '',
    roleId: assignedRole,
    genderId: data.genderId || null,
    phonenumber: data.phonenumber ? String(data.phonenumber).trim() : '',
    image: data.avatar || data.image || null,
    dob: data.dob || null,
    isActiveEmail: false,
    statusId: USER_STATUS.ACTIVE,
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    message: 'OK',
    data: serializeUser(created),
  };
}

async function handleLogin(data) {
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  const password = typeof data.password === 'string' ? data.password : '';

  if (!email || !password) {
    return {
      httpStatus: 400,
      errCode: 4,
      errMessage: 'Missing required parameters!',
    };
  }

  const user = await db.User.findOne({
    where: { email },
    raw: true,
  });

  if (!user) {
    return {
      httpStatus: 401,
      errCode: 1,
      errMessage: "Your email isn't exist in our system. Please try another email.",
    };
  }

  if (user.statusId !== USER_STATUS.ACTIVE) {
    return {
      httpStatus: 403,
      errCode: 2,
      errMessage: 'User account is inactive or suspended!',
    };
  }

  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) {
    return {
      httpStatus: 401,
      errCode: 3,
      errMessage: 'Wrong password',
    };
  }

  const safeUser = serializeUser(user);
  const accessToken = signAccessToken(safeUser);

  return {
    errCode: 0,
    errMessage: 'OK',
    user: safeUser,
    accessToken,
  };
}

async function handleSocialLogin(data) {
  if (!isFirebaseConfigured()) {
    return {
      httpStatus: 503,
      errCode: 503,
      errMessage:
        'Social login is not configured on this server. Set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_PROJECT_ID.',
    };
  }

  const idToken = data.idToken || data.token;
  if (!idToken || typeof idToken !== 'string') {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing Firebase idToken!',
    };
  }

  let decoded;
  try {
    decoded = await verifyFirebaseIdToken(idToken);
  } catch (err) {
    return {
      httpStatus: 401,
      errCode: 401,
      errMessage: err.code === 'FIREBASE_NOT_CONFIGURED' ? err.message : 'Invalid or expired Firebase ID token',
    };
  }

  const email = decoded.email ? decoded.email.toLowerCase() : null;
  if (!email) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Firebase social account does not provide an email address',
    };
  }

  let user = await db.User.findOne({ where: { email }, raw: false });
  if (!user) {
    const displayName = (decoded.name || email.split('@')[0] || 'User').trim();
    const parts = displayName.split(/\s+/);
    const firstName = parts.length > 1 ? parts.slice(0, -1).join(' ') : '';
    const lastName = parts[parts.length - 1] || displayName;

    // Random unguessable password hash — never a hardcoded secret
    const randomPasswordHash = await hashPassword(crypto.randomBytes(32).toString('hex'));

    user = await db.User.create({
      email,
      password: randomPasswordHash,
      firstName,
      lastName,
      phonenumber: decoded.phone_number || '',
      image: decoded.picture || null,
      isActiveEmail: Boolean(decoded.email_verified),
      roleId: ROLES.CUSTOMER,
      statusId: USER_STATUS.ACTIVE,
    });
  } else if (user.statusId !== USER_STATUS.ACTIVE) {
    return {
      httpStatus: 403,
      errCode: 2,
      errMessage: 'User account is inactive or suspended!',
    };
  }

  const safeUser = serializeUser(user);
  const accessToken = signAccessToken(safeUser);

  return {
    errCode: 0,
    errMessage: 'OK',
    user: safeUser,
    accessToken,
  };
}

async function handleRegisterPhone(data) {
  if (!isFirebaseConfigured()) {
    return {
      httpStatus: 503,
      errCode: 503,
      errMessage:
        'Phone registration via Firebase is not configured on this server. Set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_PROJECT_ID.',
    };
  }

  const idToken = data.idToken || data.token;
  if (!idToken || typeof idToken !== 'string') {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing Firebase Phone Auth idToken!',
    };
  }

  let decoded;
  try {
    decoded = await verifyFirebaseIdToken(idToken);
  } catch {
    return {
      httpStatus: 401,
      errCode: 401,
      errMessage: 'Invalid or expired Firebase Phone ID token',
    };
  }

  const verifiedPhone = decoded.phone_number;
  if (!verifiedPhone) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Firebase token does not contain a verified phone number',
    };
  }

  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  const password = typeof data.password === 'string' ? data.password : '';
  const lastName = typeof data.lastName === 'string' ? data.lastName.trim() : '';

  if (!email || !EMAIL_REGEX.test(email) || password.length < 6 || !lastName) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Valid email, lastName, and password (>=6 chars) are required!',
    };
  }

  const existing = await db.User.findOne({
    where: {
      [Op.or]: [{ email }, { phonenumber: verifiedPhone }],
    },
    raw: true,
  });
  if (existing) {
    return {
      httpStatus: 409,
      errCode: 1,
      errMessage: 'Email or phone number is already registered!',
    };
  }

  const hashedPassword = await hashPassword(password);
  const created = await db.User.create({
    email,
    password: hashedPassword,
    firstName: data.firstName ? String(data.firstName).trim() : '',
    lastName,
    address: data.address ? String(data.address).trim() : '',
    genderId: data.genderId || null,
    phonenumber: verifiedPhone,
    dob: data.dob || null,
    isActiveEmail: false,
    roleId: ROLES.CUSTOMER,
    statusId: USER_STATUS.ACTIVE,
  });

  const safeUser = serializeUser(created);
  const accessToken = signAccessToken(safeUser);

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    user: safeUser,
    accessToken,
  };
}

async function updateUserData(data, actorUser) {
  const isSuperAdmin = actorUser && actorUser.roleId === ROLES.ADMIN;
  const requestedId = data.id ? Number(data.id) : actorUser.id;

  if (!isSuperAdmin && Number(requestedId) !== Number(actorUser.id)) {
    return {
      httpStatus: 403,
      errCode: 403,
      errMessage: 'Forbidden: You can only update your own profile',
    };
  }

  const user = await db.User.findOne({
    where: { id: requestedId },
    raw: false,
  });

  if (!user) {
    return {
      httpStatus: 404,
      errCode: 1,
      errMessage: 'User not found!',
    };
  }

  if (data.firstName !== undefined) user.firstName = data.firstName;
  if (data.lastName !== undefined) user.lastName = data.lastName;
  if (data.address !== undefined) user.address = data.address;
  if (data.genderId !== undefined) user.genderId = data.genderId;
  if (data.phonenumber !== undefined) user.phonenumber = data.phonenumber;
  if (data.dob !== undefined) user.dob = data.dob;
  if (data.image !== undefined && data.image !== '') user.image = data.image;
  if (data.avatar !== undefined && data.avatar !== '') user.image = data.avatar;

  // Only Super Admin (R1) may modify roleId or statusId
  if (isSuperAdmin) {
    if (data.roleId !== undefined && Object.values(ROLES).includes(data.roleId)) {
      user.roleId = data.roleId;
    }
    if (data.statusId !== undefined && Object.values(USER_STATUS).includes(data.statusId)) {
      user.statusId = data.statusId;
    }
  }

  await user.save();

  return {
    errCode: 0,
    errMessage: 'Update the user succeeds!',
    data: serializeUser(user),
  };
}

async function deleteUser(userId, actorUser) {
  if (!userId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameters!',
    };
  }

  if (actorUser && Number(userId) === Number(actorUser.id)) {
    return {
      httpStatus: 400,
      errCode: 3,
      errMessage: 'You cannot delete your own account',
    };
  }

  const foundUser = await db.User.findOne({
    where: { id: userId },
    raw: false,
  });

  if (!foundUser) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: "The user isn't exist",
    };
  }

  // Only Super Admin (R1) may delete another Admin
  if (foundUser.roleId === ROLES.ADMIN && actorUser?.roleId !== ROLES.ADMIN) {
    return {
      httpStatus: 403,
      errCode: 403,
      errMessage: 'Forbidden: Only Super Admin (R1) can delete an Admin account',
    };
  }

  await foundUser.destroy();

  return {
    errCode: 0,
    errMessage: 'The user is deleted',
    message: 'The user is deleted',
  };
}

async function handleChangePassword(data, actorUser) {
  const userId = actorUser.id;
  const oldpassword = data.oldpassword || data.oldPassword;
  const newPassword = data.password || data.newPassword;

  if (!newPassword || !oldpassword) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  if (String(newPassword).length < 6) {
    return {
      httpStatus: 400,
      errCode: 3,
      errMessage: 'New password must be at least 6 characters long!',
    };
  }

  const user = await db.User.findOne({
    where: { id: userId },
    raw: false,
  });

  if (!user) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'User not found!',
    };
  }

  const matches = await bcrypt.compare(String(oldpassword), user.password);
  if (!matches) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Mật khẩu cũ không chính xác',
    };
  }

  user.password = await hashPassword(newPassword);
  await user.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function getAllUser(query = {}) {
  const pagination = parsePagination(query);
  const keyword = cleanKeyword(query.keyword);

  const where = { statusId: USER_STATUS.ACTIVE };
  if (keyword) {
    where[Op.or] = [
      { phonenumber: { [Op.substring]: keyword } },
      { email: { [Op.substring]: keyword } },
      { firstName: { [Op.substring]: keyword } },
      { lastName: { [Op.substring]: keyword } },
    ];
  }

  const result = await db.User.findAndCountAll({
    where,
    attributes: {
      exclude: [
        'password',
        'usertoken',
        'verifyEmailToken',
        'verifyEmailExpiresAt',
        'resetPasswordToken',
        'resetPasswordExpiresAt',
      ],
    },
    include: [
      { model: db.Allcode, as: 'roleData', attributes: ['value', 'code'] },
      { model: db.Allcode, as: 'genderData', attributes: ['value', 'code'] },
    ],
    order: [['createdAt', 'DESC']],
    ...pagination,
    raw: true,
    nest: true,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: result.rows.map((row) => serializeUser(row)),
    count: result.count,
  };
}

async function getDetailUserById(requestedId, actorUser) {
  const targetId = requestedId ? Number(requestedId) : actorUser.id;
  if (!targetId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameters!',
    };
  }

  const isAdmin = actorUser && ADMIN_ROLES.includes(actorUser.roleId);
  if (!isAdmin && Number(targetId) !== Number(actorUser.id)) {
    return {
      httpStatus: 403,
      errCode: 403,
      errMessage: 'Forbidden: You can only view your own profile',
    };
  }

  const user = await db.User.findOne({
    where: { id: targetId, statusId: USER_STATUS.ACTIVE },
    include: [
      { model: db.Allcode, as: 'roleData', attributes: ['value', 'code'] },
      { model: db.Allcode, as: 'genderData', attributes: ['value', 'code'] },
    ],
    raw: true,
    nest: true,
  });

  if (!user) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'User not found!',
    };
  }

  return {
    errCode: 0,
    errMessage: 'OK',
    data: serializeUser(user),
  };
}

async function getDetailUserByEmail(email) {
  const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!normalized) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameters!',
    };
  }

  const user = await db.User.findOne({
    where: { email: normalized, statusId: USER_STATUS.ACTIVE },
    raw: true,
  });

  if (!user) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'User not found!',
    };
  }

  return {
    errCode: 0,
    errMessage: 'OK',
    data: serializeUser(user),
  };
}

async function handleSendVerifyEmailUser(actorUser) {
  const user = await db.User.findOne({
    where: { id: actorUser.id, statusId: USER_STATUS.ACTIVE },
    raw: false,
  });

  if (!user) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'User not found!',
    };
  }

  const token = generateSecureToken();
  user.verifyEmailToken = token;
  user.verifyEmailExpiresAt = new Date(Date.now() + TOKEN_TTL_MS.VERIFY_EMAIL);
  await user.save();

  await emailService.sendSimpleEmail({
    firstName: user.firstName,
    lastName: user.lastName,
    redirectLink: buildVerifyEmailUrl(token, user.id),
    email: user.email,
    type: 'verifyEmail',
  });

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function handleVerifyEmailUser(data, actorUser) {
  const token = typeof data.token === 'string' ? data.token.trim() : '';
  if (!token) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const user = await db.User.findOne({
    where: { id: actorUser.id, statusId: USER_STATUS.ACTIVE },
    raw: false,
  });

  if (!user || !user.verifyEmailToken || !timingSafeTokenEquals(user.verifyEmailToken, token)) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Invalid verification token!',
    };
  }

  if (!user.verifyEmailExpiresAt || new Date(user.verifyEmailExpiresAt).getTime() < Date.now()) {
    return {
      httpStatus: 400,
      errCode: 3,
      errMessage: 'Verification token has expired!',
    };
  }

  user.isActiveEmail = true;
  user.verifyEmailToken = null;
  user.verifyEmailExpiresAt = null;
  await user.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function handleSendEmailForgotPassword(emailRaw) {
  const email = typeof emailRaw === 'string' ? emailRaw.trim().toLowerCase() : '';
  if (!email) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const user = await db.User.findOne({
    where: { email, statusId: USER_STATUS.ACTIVE },
    raw: false,
  });

  if (!user) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: "Your email isn't exist in our system. Please try another email",
    };
  }

  const token = generateSecureToken();
  user.resetPasswordToken = token;
  user.resetPasswordExpiresAt = new Date(Date.now() + TOKEN_TTL_MS.RESET_PASSWORD);
  await user.save();

  await emailService.sendSimpleEmail({
    firstName: user.firstName,
    lastName: user.lastName,
    redirectLink: buildForgotPasswordUrl(token, user.id),
    email: user.email,
    type: 'forgotpassword',
  });

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function handleForgotPassword(data) {
  const userId = data.id;
  const token = typeof data.token === 'string' ? data.token.trim() : '';
  const password = typeof data.password === 'string' ? data.password : '';

  if (!userId || !token || !password) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  if (password.length < 6) {
    return {
      httpStatus: 400,
      errCode: 3,
      errMessage: 'Password must be at least 6 characters long!',
    };
  }

  const user = await db.User.findOne({
    where: { id: userId, statusId: USER_STATUS.ACTIVE },
    raw: false,
  });

  if (!user || !user.resetPasswordToken || !timingSafeTokenEquals(user.resetPasswordToken, token)) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Invalid password reset token!',
    };
  }

  if (!user.resetPasswordExpiresAt || new Date(user.resetPasswordExpiresAt).getTime() < Date.now()) {
    return {
      httpStatus: 400,
      errCode: 4,
      errMessage: 'Password reset token has expired!',
    };
  }

  user.password = await hashPassword(password);
  user.resetPasswordToken = null;
  user.resetPasswordExpiresAt = null;
  await user.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function checkPhonenumberEmail(query = {}) {
  const phonenumber = cleanKeyword(query.phonenumber);
  const email = cleanKeyword(query.email).toLowerCase();

  if (phonenumber) {
    const phoneUser = await db.User.findOne({
      where: { phonenumber },
      attributes: ['id'],
      raw: true,
    });
    if (phoneUser) {
      return {
        errCode: 0,
        exists: true,
        isCheck: true,
        errMessage: 'Số điện thoại đã tồn tại',
      };
    }
  }

  if (email) {
    const emailUser = await db.User.findOne({
      where: { email },
      attributes: ['id'],
      raw: true,
    });
    if (emailUser) {
      return {
        errCode: 0,
        exists: true,
        isCheck: true,
        errMessage: 'Email đã tồn tại',
      };
    }
  }

  return {
    errCode: 0,
    exists: false,
    isCheck: false,
    errMessage: 'Hợp lệ',
  };
}

module.exports = {
  hashPassword,
  handleCreateNewUser,
  handleLogin,
  handleSocialLogin,
  handleRegisterPhone,
  updateUserData,
  deleteUser,
  handleChangePassword,
  getAllUser,
  getDetailUserById,
  getDetailUserByEmail,
  handleSendVerifyEmailUser,
  handleVerifyEmailUser,
  handleSendEmailForgotPassword,
  handleForgotPassword,
  checkPhonenumberEmail,
};
