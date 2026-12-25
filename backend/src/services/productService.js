'use strict';

const { Op } = require('sequelize');
const db = require('../models');
const recommenderService = require('./recommenderService');
const { normalizeImage } = require('../utils/serializer');
const { parsePagination, cleanKeyword } = require('../utils/pagination');
const { PRODUCT_STATUS } = require('../utils/constants');

const PRODUCT_EAGER_INCLUDES = [
  { model: db.Allcode, as: 'brandData', attributes: ['value', 'code'] },
  { model: db.Allcode, as: 'categoryData', attributes: ['value', 'code'] },
  { model: db.Allcode, as: 'statusData', attributes: ['value', 'code'] },
  {
    model: db.ProductDetail,
    as: 'productDetailData',
    include: [
      { model: db.ProductImage, as: 'productImageData' },
      {
        model: db.ProductDetailSize,
        as: 'productDetailSizeData',
        include: [{ model: db.Allcode, as: 'sizeData', attributes: ['value', 'code'] }],
      },
    ],
  },
];

function formatProductRecord(productInstance) {
  const plain =
    typeof productInstance.get === 'function' ? productInstance.get({ plain: true }) : { ...productInstance };

  const details = (plain.productDetailData || []).map((detail) => {
    const productImage = (detail.productImageData || []).map((img) => ({
      ...img,
      image: normalizeImage(img.image),
    }));
    const productDetailSize = detail.productDetailSizeData || [];

    return {
      id: detail.id,
      productId: detail.productId,
      nameDetail: detail.nameDetail,
      originalPrice: Number(detail.originalPrice) || 0,
      discountPrice: Number(detail.discountPrice) || 0,
      description: detail.description,
      createdAt: detail.createdAt,
      updatedAt: detail.updatedAt,
      productImage,
      productDetailSize,
    };
  });

  const firstPrice = details.length > 0 ? details[0].discountPrice : 0;

  return {
    id: plain.id,
    name: plain.name,
    contentHTML: plain.contentHTML,
    contentMarkdown: plain.contentMarkdown,
    statusId: plain.statusId,
    categoryId: plain.categoryId,
    view: plain.view,
    madeby: plain.madeby,
    material: plain.material,
    brandId: plain.brandId,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
    brandData: plain.brandData || null,
    categoryData: plain.categoryData || null,
    statusData: plain.statusData || null,
    price: firstPrice,
    productDetail: details,
  };
}

async function createNewProduct(data) {
  if (!data.name || !data.categoryId || !data.brandId || !data.image || !data.nameDetail) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const created = await db.sequelize.transaction(async (transaction) => {
    const product = await db.Product.create(
      {
        name: String(data.name).trim(),
        contentHTML: data.contentHTML || '',
        contentMarkdown: data.contentMarkdown || '',
        statusId: PRODUCT_STATUS.ACTIVE,
        categoryId: data.categoryId,
        madeby: data.madeby || '',
        material: data.material || '',
        brandId: data.brandId,
        view: 0,
      },
      { transaction }
    );

    const productDetail = await db.ProductDetail.create(
      {
        productId: product.id,
        description: data.description || '',
        originalPrice: Math.max(0, Number(data.originalPrice) || 0),
        discountPrice: Math.max(0, Number(data.discountPrice) || 0),
        nameDetail: String(data.nameDetail).trim(),
      },
      { transaction }
    );

    await db.ProductImage.create(
      {
        productdetailId: productDetail.id,
        caption: data.caption || data.nameDetail,
        image: data.image,
      },
      { transaction }
    );

    await db.ProductDetailSize.create(
      {
        productdetailId: productDetail.id,
        width: data.width || '',
        height: data.height || '',
        sizeId: data.sizeId || null,
        weight: data.weight || '',
        stock: Math.max(0, Number.parseInt(data.stock, 10) || 0),
      },
      { transaction }
    );

    return product;
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: created,
  };
}

async function listProducts(query = {}, { onlyActive = false } = {}) {
  const pagination = parsePagination(query);
  const keyword = cleanKeyword(query.keyword);

  const where = {};
  if (onlyActive) {
    where.statusId = PRODUCT_STATUS.ACTIVE;
  }
  if (query.categoryId && query.categoryId !== 'ALL' && query.categoryId !== 'undefined') {
    where.categoryId = query.categoryId;
  }
  if (query.brandId && query.brandId !== 'ALL' && query.brandId !== 'undefined') {
    where.brandId = query.brandId;
  }
  if (keyword) {
    where.name = { [Op.substring]: keyword };
  }

  const order = [];
  if (String(query.sortName) === 'true') {
    order.push(['name', 'ASC']);
  } else {
    order.push(['createdAt', 'DESC']);
  }

  const result = await db.Product.findAndCountAll({
    where,
    include: PRODUCT_EAGER_INCLUDES,
    distinct: true,
    order,
    ...pagination,
    raw: false,
  });

  const rows = result.rows.map(formatProductRecord);
  if (String(query.sortPrice) === 'true') {
    rows.sort((a, b) => (a.price || 0) - (b.price || 0));
  }

  return {
    errCode: 0,
    errMessage: 'OK',
    data: rows,
    count: result.count,
  };
}

async function getAllProductAdmin(query = {}) {
  return listProducts(query, { onlyActive: false });
}

async function getAllProductUser(query = {}) {
  return listProducts(query, { onlyActive: true });
}

async function setProductStatus(data, statusId) {
  if (!data.id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const product = await db.Product.findOne({ where: { id: data.id }, raw: false });
  if (!product) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: "The product isn't exist",
    };
  }

  product.statusId = statusId;
  await product.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function UnactiveProduct(data) {
  return setProductStatus(data, PRODUCT_STATUS.INACTIVE);
}

async function ActiveProduct(data) {
  return setProductStatus(data, PRODUCT_STATUS.ACTIVE);
}

async function getDetailProductById(id) {
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const product = await db.Product.findOne({
    where: { id },
    include: PRODUCT_EAGER_INCLUDES,
    raw: false,
  });

  if (!product) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: "The product isn't exist",
    };
  }

  // Atomic view increment — does not trigger audit log spam
  await db.Product.increment('view', { by: 1, where: { id } });

  const formatted = formatProductRecord(product);
  formatted.view = (Number(formatted.view) || 0) + 1;

  return {
    errCode: 0,
    errMessage: 'OK',
    data: formatted,
  };
}

async function updateProduct(data) {
  if (!data.id || !data.categoryId || !data.brandId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const product = await db.Product.findOne({ where: { id: data.id }, raw: false });
  if (!product) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: "The product isn't exist",
    };
  }

  if (data.name !== undefined) product.name = String(data.name).trim();
  if (data.material !== undefined) product.material = data.material;
  if (data.madeby !== undefined) product.madeby = data.madeby;
  product.brandId = data.brandId;
  product.categoryId = data.categoryId;
  if (data.contentMarkdown !== undefined) product.contentMarkdown = data.contentMarkdown;
  if (data.contentHTML !== undefined) product.contentHTML = data.contentHTML;

  await product.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function getAllProductDetailById(query = {}) {
  if (!query.id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const pagination = parsePagination(query);

  const result = await db.ProductDetail.findAndCountAll({
    where: { productId: query.id },
    include: [
      { model: db.ProductImage, as: 'productImageData' },
      {
        model: db.ProductDetailSize,
        as: 'productDetailSizeData',
        include: [{ model: db.Allcode, as: 'sizeData', attributes: ['value', 'code'] }],
      },
    ],
    distinct: true,
    ...pagination,
    raw: false,
  });

  const rows = result.rows.map((detailInstance) => {
    const plain = detailInstance.get({ plain: true });
    return {
      ...plain,
      productImageData: (plain.productImageData || []).map((img) => ({
        ...img,
        image: normalizeImage(img.image),
      })),
      productsize: plain.productDetailSizeData || [],
    };
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: rows,
    count: result.count,
  };
}

async function getAllProductDetailImageById(query = {}) {
  if (!query.id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const pagination = parsePagination(query);

  const result = await db.ProductImage.findAndCountAll({
    where: { productdetailId: query.id },
    ...pagination,
    raw: true,
  });

  const rows = result.rows.map((item) => ({
    ...item,
    image: normalizeImage(item.image),
  }));

  return {
    errCode: 0,
    errMessage: 'OK',
    data: rows,
    count: result.count,
  };
}

async function createNewProductDetail(data) {
  if (!data.image || !data.nameDetail || data.originalPrice === undefined || data.discountPrice === undefined || !data.id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const created = await db.sequelize.transaction(async (transaction) => {
    const product = await db.Product.findByPk(data.id, { transaction });
    if (!product) {
      const err = new Error('Product not found!');
      err.statusCode = 404;
      err.errCode = 2;
      throw err;
    }

    const productDetail = await db.ProductDetail.create(
      {
        productId: data.id,
        description: data.description || '',
        originalPrice: Math.max(0, Number(data.originalPrice) || 0),
        discountPrice: Math.max(0, Number(data.discountPrice) || 0),
        nameDetail: String(data.nameDetail).trim(),
      },
      { transaction }
    );

    await db.ProductImage.create(
      {
        productdetailId: productDetail.id,
        caption: data.caption || data.nameDetail,
        image: data.image,
      },
      { transaction }
    );

    await db.ProductDetailSize.create(
      {
        productdetailId: productDetail.id,
        width: data.width || '',
        height: data.height || '',
        sizeId: data.sizeId || null,
        weight: data.weight || '',
        stock: Math.max(0, Number.parseInt(data.stock, 10) || 0),
      },
      { transaction }
    );

    return productDetail;
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: created,
  };
}

async function updateProductDetail(data) {
  if (!data.nameDetail || data.originalPrice === undefined || data.discountPrice === undefined || !data.id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const productDetail = await db.ProductDetail.findOne({ where: { id: data.id }, raw: false });
  if (!productDetail) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Product detail not found!',
    };
  }

  productDetail.nameDetail = String(data.nameDetail).trim();
  productDetail.originalPrice = Math.max(0, Number(data.originalPrice) || 0);
  productDetail.discountPrice = Math.max(0, Number(data.discountPrice) || 0);
  if (data.description !== undefined) productDetail.description = data.description;
  await productDetail.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function getDetailProductDetailById(id) {
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const productDetail = await db.ProductDetail.findOne({ where: { id }, raw: true });
  if (!productDetail) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Product detail not found!',
    };
  }

  return {
    errCode: 0,
    errMessage: 'OK',
    data: productDetail,
  };
}

async function createNewProductDetailImage(data) {
  if (!data.image || !data.caption || !data.id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  await db.ProductImage.create({
    productdetailId: data.id,
    caption: data.caption,
    image: data.image,
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
  };
}

async function getDetailProductImageById(id) {
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const img = await db.ProductImage.findOne({ where: { id }, raw: true });
  if (!img) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Product Image not found!',
    };
  }

  img.image = normalizeImage(img.image);
  return {
    errCode: 0,
    errMessage: 'OK',
    data: img,
  };
}

async function updateProductDetailImage(data) {
  if (!data.id || !data.caption || !data.image) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const productImage = await db.ProductImage.findOne({ where: { id: data.id }, raw: false });
  if (!productImage) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Product Image not found!',
    };
  }

  productImage.caption = data.caption;
  productImage.image = data.image;
  await productImage.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function deleteProductDetailImage(data) {
  const id = data?.id ?? data;
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const productImage = await db.ProductImage.findOne({ where: { id }, raw: false });
  if (!productImage) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Product Image not found!',
    };
  }

  await productImage.destroy();
  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function deleteProductDetail(data) {
  const id = data?.id ?? data;
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const deleted = await db.sequelize.transaction(async (transaction) => {
    const productDetail = await db.ProductDetail.findOne({
      where: { id },
      transaction,
      raw: false,
    });
    if (!productDetail) return false;

    await db.ProductImage.destroy({ where: { productdetailId: id }, transaction });
    const sizes = await db.ProductDetailSize.findAll({
      where: { productdetailId: id },
      transaction,
      raw: false,
    });
    for (const s of sizes) {
      await s.destroy({ transaction });
    }
    await productDetail.destroy({ transaction });
    return true;
  });

  if (!deleted) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Product detail not found!',
    };
  }

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function getAllProductDetailSizeById(query = {}) {
  if (!query.id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const pagination = parsePagination(query);

  const result = await db.ProductDetailSize.findAndCountAll({
    where: { productdetailId: query.id },
    include: [{ model: db.Allcode, as: 'sizeData', attributes: ['value', 'code'] }],
    ...pagination,
    raw: true,
    nest: true,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: result.rows,
    count: result.count,
  };
}

async function createNewProductDetailSize(data) {
  if (!data.productdetailId || !data.sizeId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const created = await db.ProductDetailSize.create({
    productdetailId: data.productdetailId,
    sizeId: data.sizeId,
    width: data.width || '',
    height: data.height || '',
    weight: data.weight || '',
    stock: Math.max(0, Number.parseInt(data.stock, 10) || 0),
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: created,
  };
}

async function getDetailProductDetailSizeById(id) {
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const record = await db.ProductDetailSize.findOne({ where: { id }, raw: true });
  if (!record) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Product Detail Size not found!',
    };
  }

  return {
    errCode: 0,
    errMessage: 'OK',
    data: record,
  };
}

async function updateProductDetailSize(data) {
  if (!data.id || !data.sizeId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const record = await db.ProductDetailSize.findOne({ where: { id: data.id }, raw: false });
  if (!record) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Product Detail Size not found!',
    };
  }

  record.sizeId = data.sizeId;
  if (data.width !== undefined) record.width = data.width;
  if (data.height !== undefined) record.height = data.height;
  if (data.weight !== undefined) record.weight = data.weight;
  if (data.stock !== undefined) {
    const parsedStock = Number.parseInt(data.stock, 10);
    if (Number.isInteger(parsedStock) && parsedStock >= 0) {
      record.stock = parsedStock;
    }
  }
  await record.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function deleteProductDetailSize(data) {
  const id = data?.id ?? data;
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const record = await db.ProductDetailSize.findOne({ where: { id }, raw: false });
  if (!record) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Product Detail Size not found!',
    };
  }

  await record.destroy();
  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function getProductFeature(limit) {
  const safeLimit = Math.min(Number.parseInt(limit, 10) || 8, 50);

  const products = await db.Product.findAll({
    where: { statusId: PRODUCT_STATUS.ACTIVE },
    include: PRODUCT_EAGER_INCLUDES,
    order: [['view', 'DESC']],
    limit: safeLimit,
    raw: false,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: products.map(formatProductRecord),
  };
}

async function getProductNew(limit) {
  const safeLimit = Math.min(Number.parseInt(limit, 10) || 8, 50);

  const products = await db.Product.findAll({
    where: { statusId: PRODUCT_STATUS.ACTIVE },
    include: PRODUCT_EAGER_INCLUDES,
    order: [['createdAt', 'DESC']],
    limit: safeLimit,
    raw: false,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: products.map(formatProductRecord),
  };
}

async function getProductShopCart(query = {}, actorUser) {
  const userId = actorUser ? actorUser.id : query.userId;
  if (!userId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const limit = Math.min(Number.parseInt(query.limit, 10) || 20, 50);

  const shopCartItems = await db.ShopCart.findAll({
    where: { userId, statusId: '0' },
    include: [
      {
        model: db.ProductDetailSize,
        as: 'productdetailsizeData',
        include: [
          {
            model: db.ProductDetail,
            as: 'productDetailData',
            attributes: ['productId'],
          },
        ],
      },
    ],
    limit,
    raw: false,
  });

  const productIds = [
    ...new Set(
      shopCartItems
        .map((c) => c.productdetailsizeData?.productDetailData?.productId)
        .filter(Boolean)
    ),
  ];

  if (productIds.length === 0) {
    return { errCode: 0, errMessage: 'OK', data: [] };
  }

  const products = await db.Product.findAll({
    where: { id: { [Op.in]: productIds }, statusId: PRODUCT_STATUS.ACTIVE },
    include: PRODUCT_EAGER_INCLUDES,
    raw: false,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: products.map(formatProductRecord),
  };
}

async function getProductRecommend(query = {}) {
  const limit = Math.min(Number.parseInt(query.limit, 10) || 8, 50);
  const contextProductId = Number.parseInt(query.productId, 10) || 0;
  const recommendedIds = await recommenderService.getRecommendedProductIds(query.userId, limit, {
    contextProductId,
  });

  let products = [];
  if (recommendedIds.length > 0) {
    products = await db.Product.findAll({
      where: {
        id: { [Op.in]: recommendedIds },
        statusId: PRODUCT_STATUS.ACTIVE,
      },
      include: PRODUCT_EAGER_INCLUDES,
      raw: false,
    });

    // Preserve recommendation score ranking order
    const orderIdx = new Map(recommendedIds.map((pid, idx) => [Number(pid), idx]));
    products.sort((a, b) => (orderIdx.get(Number(a.id)) ?? 999) - (orderIdx.get(Number(b.id)) ?? 999));
  }

  // Fill remaining slots with top viewed active products if ratings are sparse
  if (products.length < limit) {
    const existingIds = products.map((p) => p.id);
    const fallback = await db.Product.findAll({
      where: {
        statusId: PRODUCT_STATUS.ACTIVE,
        ...(existingIds.length > 0 ? { id: { [Op.notIn]: existingIds } } : {}),
      },
      include: PRODUCT_EAGER_INCLUDES,
      order: [['view', 'DESC']],
      limit: limit - products.length,
      raw: false,
    });
    products = products.concat(fallback);
  }

  return {
    errCode: 0,
    errMessage: 'OK',
    data: products.map(formatProductRecord),
  };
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
