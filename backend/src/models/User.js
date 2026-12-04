'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.belongsTo(models.Allcode, { foreignKey: 'genderId', targetKey: 'code', as: 'genderData', constraints: false });
      User.belongsTo(models.Allcode, { foreignKey: 'roleId', targetKey: 'code', as: 'roleData', constraints: false });
      User.hasMany(models.AddressUser, { foreignKey: 'userId', as: 'addresses' });
      User.hasMany(models.OrderProduct, { foreignKey: 'shipperId', as: 'shippedOrders' });
    }
  }

  User.init(
    {
      email: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true,
      },
      password: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      firstName: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      lastName: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      address: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      genderId: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      phonenumber: {
        type: DataTypes.STRING(30),
        allowNull: true,
      },
      image: {
        type: DataTypes.TEXT('long'),
        allowNull: true,
      },
      dob: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      isActiveEmail: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      roleId: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: 'R2',
      },
      statusId: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: 'S1',
      },
      usertoken: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      verifyEmailToken: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      verifyEmailExpiresAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      resetPasswordToken: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      resetPasswordExpiresAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'User',
      tableName: 'users',
    }
  );

  return User;
};
