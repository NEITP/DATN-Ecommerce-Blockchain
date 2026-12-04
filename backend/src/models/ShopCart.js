'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ShopCart extends Model {
    static associate(models) {
      ShopCart.belongsTo(models.User, { foreignKey: 'userId', as: 'userData' });
      ShopCart.belongsTo(models.ProductDetailSize, { foreignKey: 'productdetailsizeId', as: 'productdetailsizeData' });
    }
  }

  ShopCart.init(
    {
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      productdetailsizeId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      statusId: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: '0',
      },
    },
    {
      sequelize,
      modelName: 'ShopCart',
      tableName: 'shopcarts',
    }
  );

  return ShopCart;
};
