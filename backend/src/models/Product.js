'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Product extends Model {
    static associate(models) {
      Product.belongsTo(models.Allcode, { foreignKey: 'categoryId', targetKey: 'code', as: 'categoryData', constraints: false });
      Product.belongsTo(models.Allcode, { foreignKey: 'brandId', targetKey: 'code', as: 'brandData', constraints: false });
      Product.belongsTo(models.Allcode, { foreignKey: 'statusId', targetKey: 'code', as: 'statusData', constraints: false });
      Product.hasMany(models.ProductDetail, { foreignKey: 'productId', as: 'productDetailData' });
      Product.hasMany(models.Comment, { foreignKey: 'productId', as: 'comments' });
    }
  }

  Product.init(
    {
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      contentHTML: {
        type: DataTypes.TEXT('long'),
        allowNull: true,
      },
      contentMarkdown: {
        type: DataTypes.TEXT('long'),
        allowNull: true,
      },
      statusId: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: 'S1',
      },
      categoryId: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      view: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      madeby: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      material: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      brandId: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'Product',
      tableName: 'products',
    }
  );

  return Product;
};
