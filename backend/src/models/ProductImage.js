'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ProductImage extends Model {
    static associate(models) {
      ProductImage.belongsTo(models.ProductDetail, { foreignKey: 'productdetailId', as: 'productDetailData' });
    }
  }

  ProductImage.init(
    {
      caption: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      productdetailId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      image: {
        type: DataTypes.TEXT('long'),
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'ProductImage',
      tableName: 'productimages',
    }
  );

  return ProductImage;
};
