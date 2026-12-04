'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class OrderDetail extends Model {
    static associate(models) {
      OrderDetail.belongsTo(models.OrderProduct, { foreignKey: 'orderId', as: 'orderData' });
      OrderDetail.belongsTo(models.ProductDetailSize, { foreignKey: 'productId', as: 'productDetailSize' });
    }
  }

  OrderDetail.init(
    {
      orderId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      // Legacy column name pointing to productdetailsizes.id
      productId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      realPrice: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'OrderDetail',
      tableName: 'orderdetails',
    }
  );

  return OrderDetail;
};
