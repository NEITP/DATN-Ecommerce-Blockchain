'use strict';

const { Op } = require('sequelize');
const db = require('../models');
const { serializeUser } = require('../utils/serializer');
const { ADMIN_ROLES, ROLES, USER_STATUS } = require('../utils/constants');

async function findSupportAdmin() {
  const configuredEmail = process.env.SEED_CHAT_ADMIN_EMAIL || 'chat@gmail.com';
  let adminUser = await db.User.findOne({
    where: { email: configuredEmail, statusId: USER_STATUS.ACTIVE },
    raw: true,
  });
  if (!adminUser) {
    adminUser = await db.User.findOne({
      where: {
        roleId: { [Op.in]: [ROLES.STAFF, ROLES.ADMIN] },
        statusId: USER_STATUS.ACTIVE,
      },
      order: [['id', 'ASC']],
      raw: true,
    });
  }
  return adminUser;
}

async function isRoomMember(roomId, actorUser) {
  if (!roomId || !actorUser) return { allowed: false, room: null };
  const room = await db.RoomMessage.findOne({ where: { id: roomId }, raw: true });
  if (!room) return { allowed: false, room: null };

  const isAdmin = ADMIN_ROLES.includes(actorUser.roleId);
  const isParticipant =
    Number(room.userOne) === Number(actorUser.id) ||
    Number(room.userTwo) === Number(actorUser.id);

  return { allowed: isAdmin || isParticipant, room };
}

function formatRoom(roomInstance) {
  const plain = typeof roomInstance.get === 'function' ? roomInstance.get({ plain: true }) : { ...roomInstance };
  if (plain.userOneData) plain.userOneData = serializeUser(plain.userOneData);
  if (plain.userTwoData) plain.userTwoData = serializeUser(plain.userTwoData);
  return plain;
}

async function createNewRoom(data, actorUser) {
  const userId1 = actorUser ? actorUser.id : data.userId1;
  if (!userId1) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameters!',
    };
  }

  const existingRoom = await db.RoomMessage.findOne({
    where: { userOne: userId1 },
    raw: true,
  });

  if (existingRoom) {
    return {
      errCode: 2,
      errMessage: 'Da Co Phong',
      data: existingRoom,
    };
  }

  const supportAdmin = await findSupportAdmin();
  if (!supportAdmin) {
    return {
      httpStatus: 404,
      errCode: 3,
      errMessage: 'No support admin account is available to create a chat room',
    };
  }

  const created = await db.RoomMessage.create({
    userOne: userId1,
    userTwo: supportAdmin.id,
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: created,
  };
}

async function sendMessage(data, actorUser) {
  const userId = actorUser ? actorUser.id : data.userId;
  const roomId = data.roomId;
  const text = typeof data.text === 'string' ? data.text.trim() : '';

  if (!userId || !roomId || !text) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameters!',
    };
  }

  const membership = await isRoomMember(roomId, actorUser);
  if (!membership.room) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Chat room not found!',
    };
  }
  if (!membership.allowed) {
    return {
      httpStatus: 403,
      errCode: 403,
      errMessage: 'Forbidden: You are not a member of this chat room',
    };
  }

  const created = await db.Message.create({
    text,
    userId,
    roomId,
    unRead: true,
  });

  const savedPlain = created.get({ plain: true });
  savedPlain.userData = actorUser ? serializeUser(actorUser) : null;

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: savedPlain,
  };
}

async function loadMessage(query = {}, actorUser) {
  const roomId = query.roomId;
  const userId = actorUser ? actorUser.id : query.userId;

  if (!roomId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameters!',
    };
  }

  const membership = await isRoomMember(roomId, actorUser);
  if (!membership.room) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Chat room not found!',
    };
  }
  if (!membership.allowed) {
    return {
      httpStatus: 403,
      errCode: 403,
      errMessage: 'Forbidden: You are not a member of this chat room',
    };
  }

  await db.Message.update(
    { unRead: false },
    {
      where: {
        roomId,
        userId: { [Op.ne]: userId },
      },
    }
  );

  const messages = await db.Message.findAll({
    where: { roomId },
    include: [{ model: db.User, as: 'userData' }],
    order: [['createdAt', 'ASC']],
    raw: false,
  });

  const formatted = messages.map((msg) => {
    const plain = msg.get({ plain: true });
    if (plain.userData) {
      plain.userData = serializeUser(plain.userData);
    }
    return plain;
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: formatted,
  };
}

async function listRoomOfUser(actorUser) {
  const userId = actorUser?.id;
  if (!userId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameters!',
    };
  }

  const rooms = await db.RoomMessage.findAll({
    where: {
      [Op.or]: [{ userOne: userId }, { userTwo: userId }],
    },
    include: [
      { model: db.Message, as: 'messageData' },
      { model: db.User, as: 'userOneData' },
      { model: db.User, as: 'userTwoData' },
    ],
    order: [['updatedAt', 'DESC']],
    raw: false,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: rooms.map(formatRoom),
  };
}

async function listRoomOfAdmin() {
  const supportAdmin = await findSupportAdmin();
  const where = supportAdmin ? { userTwo: supportAdmin.id } : {};

  const rooms = await db.RoomMessage.findAll({
    where,
    include: [
      { model: db.Message, as: 'messageData' },
      { model: db.User, as: 'userOneData' },
      { model: db.User, as: 'userTwoData' },
    ],
    order: [['updatedAt', 'DESC']],
    raw: false,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: rooms.map(formatRoom),
  };
}

module.exports = {
  isRoomMember,
  createNewRoom,
  sendMessage,
  loadMessage,
  listRoomOfUser,
  listRoomOfAdmin,
};
