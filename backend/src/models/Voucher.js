'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Voucher extends Model {
    static associate(models) {
      Voucher.belongsTo(models.TypeVoucher, { foreignKey: 'typeVoucherId', targetKey: 'id', as: 'typeVoucherOfVoucherData' });
      Voucher.hasMany(models.OrderProduct, { foreignKey: 'voucherId', as: 'voucherData' });
      Voucher.hasMany(models.VoucherUsed, { foreignKey: 'voucherId', as: 'voucherUseds' });
    }
  }

  Voucher.init(
    {
      fromDate: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      toDate: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      typeVoucherId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      amount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      codeVoucher: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },
    },
    {
      sequelize,
      modelName: 'Voucher',
      tableName: 'vouchers',
    }
  );

  return Voucher;
};
