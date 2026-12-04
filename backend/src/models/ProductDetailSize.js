'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ProductDetailSize extends Model {
    static associate(models) {
      ProductDetailSize.belongsTo(models.Allcode, { foreignKey: 'sizeId', targetKey: 'code', as: 'sizeData', constraints: false });
      ProductDetailSize.belongsTo(models.ProductDetail, { foreignKey: 'productdetailId', as: 'productDetailData' });
    }
  }

  ProductDetailSize.init(
    {
      productdetailId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      width: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      height: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      weight: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      sizeId: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      stock: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: 'ProductDetailSize',
      tableName: 'productdetailsizes',
    }
  );

  return ProductDetailSize;
};
