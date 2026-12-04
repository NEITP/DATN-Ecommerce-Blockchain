'use strict';

const productService = require('../services/productService');
const { sendServiceResponse } = require('../utils/errors');

async function createNewProduct(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.createNewProduct(req.body));
  } catch (error) {
    return next(error);
  }
}

async function getAllProductAdmin(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.getAllProductAdmin(req.query));
  } catch (error) {
    return next(error);
  }
}

async function getAllProductUser(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.getAllProductUser(req.query));
  } catch (error) {
    return next(error);
  }
}

async function UnactiveProduct(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.UnactiveProduct(req.body));
  } catch (error) {
    return next(error);
  }
}

async function ActiveProduct(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.ActiveProduct(req.body));
  } catch (error) {
    return next(error);
  }
}

async function getDetailProductById(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.getDetailProductById(req.query.id));
  } catch (error) {
    return next(error);
  }
}

async function updateProduct(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.updateProduct(req.body));
  } catch (error) {
    return next(error);
  }
}

async function getAllProductDetailById(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.getAllProductDetailById(req.query));
  } catch (error) {
    return next(error);
  }
}

async function getAllProductDetailImageById(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.getAllProductDetailImageById(req.query));
  } catch (error) {
    return next(error);
  }
}

async function createNewProductDetail(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.createNewProductDetail(req.body));
  } catch (error) {
    return next(error);
  }
}

async function updateProductDetail(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.updateProductDetail(req.body));
  } catch (error) {
    return next(error);
  }
}

async function getDetailProductDetailById(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.getDetailProductDetailById(req.query.id));
  } catch (error) {
    return next(error);
  }
}

async function createNewProductDetailImage(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.createNewProductDetailImage(req.body));
  } catch (error) {
    return next(error);
  }
}

async function getDetailProductImageById(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.getDetailProductImageById(req.query.id));
  } catch (error) {
    return next(error);
  }
}

async function updateProductDetailImage(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.updateProductDetailImage(req.body));
  } catch (error) {
    return next(error);
  }
}

async function deleteProductDetailImage(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    return sendServiceResponse(res, await productService.deleteProductDetailImage({ id }));
  } catch (error) {
    return next(error);
  }
}

async function deleteProductDetail(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    return sendServiceResponse(res, await productService.deleteProductDetail({ id }));
  } catch (error) {
    return next(error);
  }
}

async function getAllProductDetailSizeById(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.getAllProductDetailSizeById(req.query));
  } catch (error) {
    return next(error);
  }
}

async function createNewProductDetailSize(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.createNewProductDetailSize(req.body));
  } catch (error) {
    return next(error);
  }
}

async function getDetailProductDetailSizeById(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.getDetailProductDetailSizeById(req.query.id));
  } catch (error) {
    return next(error);
  }
}

async function updateProductDetailSize(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.updateProductDetailSize(req.body));
  } catch (error) {
    return next(error);
  }
}

async function deleteProductDetailSize(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    return sendServiceResponse(res, await productService.deleteProductDetailSize({ id }));
  } catch (error) {
    return next(error);
  }
}

async function getProductFeature(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.getProductFeature(req.query.limit));
  } catch (error) {
    return next(error);
  }
}

async function getProductNew(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.getProductNew(req.query.limit));
  } catch (error) {
    return next(error);
  }
}

async function getProductShopCart(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.getProductShopCart(req.query, req.user));
  } catch (error) {
    return next(error);
  }
}

async function getProductRecommend(req, res, next) {
  try {
    return sendServiceResponse(res, await productService.getProductRecommend(req.query));
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createNewProduct,
  getAllProductAdmin,
  getAllProductUser,
  UnactiveProduct,
  ActiveProduct,
  getDetailProductById,
  updateProduct,
  getAllProductDetailById,
  getAllProductDetailImageById,
  createNewProductDetail,
  updateProductDetail,
  getDetailProductDetailById,
  createNewProductDetailImage,
  getDetailProductImageById,
  updateProductDetailImage,
  deleteProductDetailImage,
  deleteProductDetail,
  getAllProductDetailSizeById,
  createNewProductDetailSize,
  getDetailProductDetailSizeById,
  updateProductDetailSize,
  deleteProductDetailSize,
  getProductFeature,
  getProductNew,
  getProductShopCart,
  getProductRecommend,
};
