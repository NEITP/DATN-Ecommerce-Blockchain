'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Allcode extends Model {
    static associate(models) {
      Allcode.hasMany(models.User, { foreignKey: 'genderId', sourceKey: 'code', as: 'genderData', constraints: false });
      Allcode.hasMany(models.User, { foreignKey: 'roleId', sourceKey: 'code', as: 'roleData', constraints: false });
      Allcode.hasMany(models.Product, { foreignKey: 'categoryId', sourceKey: 'code', as: 'categoryData', constraints: false });
      Allcode.hasMany(models.Product, { foreignKey: 'brandId', sourceKey: 'code', as: 'brandData', constraints: false });
      Allcode.hasMany(models.Product, { foreignKey: 'statusId', sourceKey: 'code', as: 'statusData', constraints: false });
      Allcode.hasMany(models.Blog, { foreignKey: 'subjectId', sourceKey: 'code', as: 'subjectData', constraints: false });
      Allcode.hasMany(models.TypeVoucher, { foreignKey: 'typeVoucher', sourceKey: 'code', as: 'typeVoucherData', constraints: false });
      Allcode.hasMany(models.ProductDetailSize, { foreignKey: 'sizeId', sourceKey: 'code', as: 'sizeData', constraints: false });
      Allcode.hasMany(models.OrderProduct, { foreignKey: 'statusId', sourceKey: 'code', as: 'statusOrderData', constraints: false });
    }
  }

  Allcode.init(
    {
      type: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      value: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      code: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },
    },
    {
      sequelize,
      modelName: 'Allcode',
      tableName: 'allcodes',
    }
  );

  return Allcode;
};
