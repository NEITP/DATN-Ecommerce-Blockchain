'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Receipt extends Model {
    static associate(models) {
      Receipt.belongsTo(models.User, { foreignKey: 'userId', as: 'userData' });
      Receipt.belongsTo(models.Supplier, { foreignKey: 'supplierId', as: 'supplierData' });
      Receipt.hasMany(models.ReceiptDetail, { foreignKey: 'receiptId', as: 'receiptDetail' });
    }
  }

  Receipt.init(
    {
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      supplierId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'Receipt',
      tableName: 'receipts',
    }
  );

  return Receipt;
};
