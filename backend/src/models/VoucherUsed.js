'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class VoucherUsed extends Model {
    static associate(models) {
      VoucherUsed.belongsTo(models.Voucher, { foreignKey: 'voucherId', as: 'voucherData' });
      VoucherUsed.belongsTo(models.User, { foreignKey: 'userId', as: 'userData' });
    }
  }

  // status: 0 = unused (saved in user's wallet), 1 = used
  VoucherUsed.init(
    {
      voucherId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      status: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: 'VoucherUsed',
      tableName: 'voucheruseds',
    }
  );

  return VoucherUsed;
};
