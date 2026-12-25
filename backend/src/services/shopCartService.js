'use strict';

const db = require('../models');
const { normalizeImage } = require('../utils/serializer');
const { positiveInteger } = require('../utils/checkout');

async function addShopCart(data, actorUser) {
  const userId = actorUser ? actorUser.id : data.userId;
  const productdetailsizeId = data.productdetailsizeId;
  const qty = positiveInteger(data.quantity);

  if (!userId || !productdetailsizeId || !qty) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing or invalid required parameter!',
    };
  }

  const sizeItem = await db.ProductDetailSize.findOne({
    where: { id: productdetailsizeId },
    raw: true,
  });

  if (!sizeItem) {
    return {
      httpStatus: 404,
      errCode: 3,
      errMessage: 'Product variant/size not found!',
    };
  }

  const availableStock = Math.max(0, Number(sizeItem.stock) || 0);

  const existingCart = await db.ShopCart.findOne({
    where: { userId, productdetailsizeId, statusId: '0' },
    raw: false,
  });

  if (existingCart) {
    const targetQty = data.type === 'UPDATE_QUANTITY' ? qty : Number(existingCart.quantity) + qty;
    if (targetQty > availableStock) {
      return {
        httpStatus: 400,
        errCode: 2,
        errMessage: `Chỉ còn ${availableStock} sản phẩm`,
        quantity: availableStock,
      };
    }
    existingCart.quantity = targetQty;
    await existingCart.save();
  } else {
    if (qty > availableStock) {
      return {
        httpStatus: 400,
        errCode: 2,
        errMessage: `Chỉ còn ${availableStock} sản phẩm`,
        quantity: availableStock,
      };
    }
    await db.ShopCart.create({
      userId,
      productdetailsizeId,
      quantity: qty,
      statusId: '0',
    });
  }

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function getAllShopCartByUserId(actorUser) {
  const userId = actorUser?.id;
  if (!userId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const cartItems = await db.ShopCart.findAll({
    where: { userId, statusId: '0' },
    include: [
      {
        model: db.ProductDetailSize,
        as: 'productdetailsizeData',
        include: [
          { model: db.Allcode, as: 'sizeData', attributes: ['value', 'code'] },
          {
            model: db.ProductDetail,
            as: 'productDetailData',
            include: [
              { model: db.Product, as: 'productData' },
              { model: db.ProductImage, as: 'productImageData' },
            ],
          },
        ],
      },
    ],
    order: [['createdAt', 'DESC']],
    raw: false,
  });

  // Preserve exact legacy shape expected by frontend
  const formatted = cartItems.map((row) => {
    const plain = row.get({ plain: true });
    const sizeData = plain.productdetailsizeData || null;
    const detailData = sizeData?.productDetailData || null;
    const productData = detailData?.productData || null;
    const images = (detailData?.productImageData || []).map((img) => ({
      ...img,
      image: normalizeImage(img.image),
    }));

    return {
      id: plain.id,
      userId: plain.userId,
      productdetailsizeId: plain.productdetailsizeId,
      quantity: plain.quantity,
      statusId: plain.statusId,
      createdAt: plain.createdAt,
      updatedAt: plain.updatedAt,
      productdetailsizeData: sizeData
        ? {
            id: sizeData.id,
            productdetailId: sizeData.productdetailId,
            width: sizeData.width,
            height: sizeData.height,
            weight: sizeData.weight,
            sizeId: sizeData.sizeId,
            stock: sizeData.stock,
            sizeData: sizeData.sizeData,
          }
        : null,
      productDetail: detailData
        ? {
            id: detailData.id,
            productId: detailData.productId,
            nameDetail: detailData.nameDetail,
            originalPrice: detailData.originalPrice,
            discountPrice: detailData.discountPrice,
            description: detailData.description,
          }
        : null,
      productDetailImage: images,
      productData,
    };
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: formatted,
  };
}

async function deleteItemShopCart(data, actorUser) {
  const id = data?.id ?? data;
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const cartItem = await db.ShopCart.findOne({
    where: { id, statusId: '0' },
    raw: false,
  });

  if (!cartItem) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Cart item not found!',
    };
  }

  if (actorUser && Number(cartItem.userId) !== Number(actorUser.id)) {
    return {
      httpStatus: 403,
      errCode: 403,
      errMessage: 'Forbidden: You can only remove items from your own cart',
    };
  }

  await cartItem.destroy();
  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

module.exports = {
  addShopCart,
  getAllShopCartByUserId,
  deleteItemShopCart,
};
