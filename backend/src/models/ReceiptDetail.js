'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ReceiptDetail extends Model {
    static associate(models) {
      ReceiptDetail.belongsTo(models.Receipt, { foreignKey: 'receiptId', as: 'receiptData' });
      ReceiptDetail.belongsTo(models.ProductDetailSize, { foreignKey: 'productDetailSizeId', as: 'productDetailSizeData' });
    }
  }

  ReceiptDetail.init(
    {
      receiptId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      productDetailSizeId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      price: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'ReceiptDetail',
      tableName: 'receiptdetails',
    }
  );

  return ReceiptDetail;
};
