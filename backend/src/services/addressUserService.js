'use strict';

const db = require('../models');
const { ADMIN_ROLES } = require('../utils/constants');

async function createNewAddressUser(data, actorUser) {
  const userId = actorUser ? actorUser.id : data.userId;
  if (!userId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter: userId',
    };
  }

  const created = await db.AddressUser.create({
    userId,
    shipName: data.shipName || '',
    shipAdress: data.shipAdress || '',
    shipEmail: data.shipEmail || '',
    shipPhonenumber: data.shipPhonenumber || '',
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: created,
  };
}

async function getAllAddressUserByUserId(requestedUserId, actorUser) {
  const isAdmin = actorUser && ADMIN_ROLES.includes(actorUser.roleId);
  const targetUserId = isAdmin && requestedUserId ? Number(requestedUserId) : actorUser.id;

  const addresses = await db.AddressUser.findAll({
    where: { userId: targetUserId },
    order: [['createdAt', 'DESC']],
    raw: true,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: addresses,
  };
}

async function deleteAddressUser(data, actorUser) {
  const id = typeof data === 'object' && data !== null ? data.id : data;
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter: id',
    };
  }

  const addressUser = await db.AddressUser.findOne({
    where: { id },
    raw: false,
  });

  if (!addressUser) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Địa chỉ user không tìm thấy',
    };
  }

  const isAdmin = actorUser && ADMIN_ROLES.includes(actorUser.roleId);
  if (!isAdmin && Number(addressUser.userId) !== Number(actorUser.id)) {
    return {
      httpStatus: 403,
      errCode: 403,
      errMessage: 'Forbidden: You can only delete your own shipping address',
    };
  }

  await addressUser.destroy();
  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function editAddressUser(data, actorUser) {
  const requiredFields = ['id', 'shipName', 'shipAdress', 'shipEmail', 'shipPhonenumber'];
  const missingField = requiredFields.find((field) => !data[field]);
  if (missingField) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: `Missing required parameter: ${missingField}`,
    };
  }

  const addressUser = await db.AddressUser.findOne({
    where: { id: data.id },
    raw: false,
  });

  if (!addressUser) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Địa chỉ người dùng không tồn tại',
    };
  }

  const isAdmin = actorUser && ADMIN_ROLES.includes(actorUser.roleId);
  if (!isAdmin && Number(addressUser.userId) !== Number(actorUser.id)) {
    return {
      httpStatus: 403,
      errCode: 403,
      errMessage: 'Forbidden: You can only edit your own shipping address',
    };
  }

  await addressUser.update({
    shipName: data.shipName,
    shipPhonenumber: data.shipPhonenumber,
    shipAdress: data.shipAdress,
    shipEmail: data.shipEmail,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: addressUser,
  };
}

async function getDetailAddressUserById(id, actorUser) {
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter: id',
    };
  }

  const address = await db.AddressUser.findOne({
    where: { id },
    raw: true,
  });

  if (!address) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Địa chỉ người dùng không tồn tại',
    };
  }

  const isAdmin = actorUser && ADMIN_ROLES.includes(actorUser.roleId);
  if (!isAdmin && Number(address.userId) !== Number(actorUser.id)) {
    return {
      httpStatus: 403,
      errCode: 403,
      errMessage: 'Forbidden: You can only view your own shipping address',
    };
  }

  return {
    errCode: 0,
    errMessage: 'OK',
    data: address,
  };
}

module.exports = {
  createNewAddressUser,
  getAllAddressUserByUserId,
  deleteAddressUser,
  editAddressUser,
  getDetailAddressUserById,
};
