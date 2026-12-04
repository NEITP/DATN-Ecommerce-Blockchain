'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ProductDetail extends Model {
    static associate(models) {
      ProductDetail.belongsTo(models.Product, { foreignKey: 'productId', as: 'productData' });
      ProductDetail.hasMany(models.ProductImage, { foreignKey: 'productdetailId', as: 'productImageData' });
      ProductDetail.hasMany(models.ProductDetailSize, { foreignKey: 'productdetailId', as: 'productDetailSizeData' });
    }
  }

  ProductDetail.init(
    {
      productId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      nameDetail: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      originalPrice: {
        type: DataTypes.BIGINT,
        allowNull: false,
        defaultValue: 0,
      },
      discountPrice: {
        type: DataTypes.BIGINT,
        allowNull: false,
        defaultValue: 0,
      },
      description: {
        type: DataTypes.TEXT('long'),
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'ProductDetail',
      tableName: 'productdetails',
    }
  );

  return ProductDetail;
};
