'use strict';

const commentService = require('../services/commentService');
const { sendServiceResponse } = require('../utils/errors');

async function createNewReview(req, res, next) {
  try {
    return sendServiceResponse(res, await commentService.createNewReview(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function getAllReviewByProductId(req, res, next) {
  try {
    return sendServiceResponse(res, await commentService.getAllReviewByProductId(req.query.id));
  } catch (error) {
    return next(error);
  }
}

async function ReplyReview(req, res, next) {
  try {
    return sendServiceResponse(res, await commentService.ReplyReview(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function deleteReview(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    return sendServiceResponse(res, await commentService.deleteReview({ id }, req.user));
  } catch (error) {
    return next(error);
  }
}

async function createNewComment(req, res, next) {
  try {
    return sendServiceResponse(res, await commentService.createNewComment(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function getAllCommentByBlogId(req, res, next) {
  try {
    return sendServiceResponse(res, await commentService.getAllCommentByBlogId(req.query.id));
  } catch (error) {
    return next(error);
  }
}

async function ReplyComment(req, res, next) {
  try {
    return sendServiceResponse(res, await commentService.ReplyComment(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function deleteComment(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    return sendServiceResponse(res, await commentService.deleteComment({ id }, req.user));
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createNewReview,
  getAllReviewByProductId,
  ReplyReview,
  deleteReview,
  createNewComment,
  getAllCommentByBlogId,
  ReplyComment,
  deleteComment,
};
