'use strict';

const db = require('../models');
const { serializeUser, normalizeImage } = require('../utils/serializer');
const { ADMIN_ROLES } = require('../utils/constants');

function formatComment(commentInstance) {
  const plain =
    typeof commentInstance.get === 'function' ? commentInstance.get({ plain: true }) : { ...commentInstance };
  plain.image = normalizeImage(plain.image);
  if (plain.user) {
    plain.user = serializeUser(plain.user);
  }
  if (Array.isArray(plain.childComment)) {
    plain.childComment = plain.childComment.map((child) => ({
      ...child,
      image: normalizeImage(child.image),
      ...(child.user ? { user: serializeUser(child.user) } : {}),
    }));
  }
  return plain;
}

async function createNewReview(data, actorUser) {
  const userId = actorUser ? actorUser.id : data.userId;
  if (!data.content || !data.productId || !userId || !data.star) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const star = Number(data.star);
  if (!Number.isInteger(star) || star < 1 || star > 5) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Star rating must be an integer between 1 and 5!',
    };
  }

  const created = await db.Comment.create({
    content: data.content,
    productId: data.productId,
    userId,
    star,
    image: data.image || null,
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: formatComment(created),
  };
}

async function getAllReviewByProductId(productId) {
  if (!productId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const reviews = await db.Comment.findAll({
    where: { productId, parentId: null },
    include: [
      { model: db.User, as: 'user' },
      {
        model: db.Comment,
        as: 'childComment',
        include: [{ model: db.User, as: 'user' }],
      },
    ],
    order: [['createdAt', 'DESC']],
    raw: false,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: reviews.map(formatComment),
  };
}

async function ReplyReview(data, actorUser) {
  const userId = actorUser ? actorUser.id : data.userId;
  if (!data.content || !data.productId || !userId || !data.parentId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  await db.Comment.create({
    content: data.content,
    productId: data.productId,
    userId,
    parentId: data.parentId,
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
  };
}

async function deleteReviewOrComment(data, actorUser) {
  const id = data?.id ?? data;
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const record = await db.Comment.findOne({ where: { id }, raw: false });
  if (!record) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Comment/Review not found!',
    };
  }

  const isAdmin = actorUser && ADMIN_ROLES.includes(actorUser.roleId);
  if (!isAdmin && Number(record.userId) !== Number(actorUser.id)) {
    return {
      httpStatus: 403,
      errCode: 403,
      errMessage: 'Forbidden: You can only delete your own review or comment',
    };
  }

  await db.Comment.destroy({ where: { parentId: id } });
  await record.destroy();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function createNewComment(data, actorUser) {
  const userId = actorUser ? actorUser.id : data.userId;
  if (!data.content || !data.blogId || !userId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const created = await db.Comment.create({
    content: data.content,
    blogId: data.blogId,
    userId,
    image: data.image || null,
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: formatComment(created),
  };
}

async function getAllCommentByBlogId(blogId) {
  if (!blogId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const comments = await db.Comment.findAll({
    where: { blogId, parentId: null },
    include: [
      { model: db.User, as: 'user' },
      {
        model: db.Comment,
        as: 'childComment',
        include: [{ model: db.User, as: 'user' }],
      },
    ],
    order: [['createdAt', 'DESC']],
    raw: false,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: comments.map(formatComment),
  };
}

async function ReplyComment(data, actorUser) {
  const userId = actorUser ? actorUser.id : data.userId;
  if (!data.content || !data.blogId || !userId || !data.parentId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  await db.Comment.create({
    content: data.content,
    blogId: data.blogId,
    userId,
    parentId: data.parentId,
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
  };
}

module.exports = {
  createNewReview,
  getAllReviewByProductId,
  ReplyReview,
  deleteReview: deleteReviewOrComment,
  createNewComment,
  getAllCommentByBlogId,
  ReplyComment,
  deleteComment: deleteReviewOrComment,
};
