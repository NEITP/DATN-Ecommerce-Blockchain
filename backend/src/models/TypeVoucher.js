'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class TypeVoucher extends Model {
    static associate(models) {
      TypeVoucher.belongsTo(models.Allcode, { foreignKey: 'typeVoucher', targetKey: 'code', as: 'typeVoucherData', constraints: false });
      TypeVoucher.hasMany(models.Voucher, { foreignKey: 'typeVoucherId', as: 'typeVoucherOfVoucherData' });
    }
  }

  TypeVoucher.init(
    {
      typeVoucher: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      value: {
        type: DataTypes.BIGINT,
        allowNull: false,
        defaultValue: 0,
      },
      maxValue: {
        type: DataTypes.BIGINT,
        allowNull: false,
        defaultValue: 0,
      },
      minValue: {
        type: DataTypes.BIGINT,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: 'TypeVoucher',
      tableName: 'typevouchers',
    }
  );

  return TypeVoucher;
};
