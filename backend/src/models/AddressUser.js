'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class AddressUser extends Model {
    static associate(models) {
      AddressUser.belongsTo(models.User, { foreignKey: 'userId', as: 'userData' });
      AddressUser.hasMany(models.OrderProduct, { foreignKey: 'addressUserId', as: 'orders' });
    }
  }

  AddressUser.init(
    {
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      shipName: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      shipAdress: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      shipEmail: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      shipPhonenumber: {
        type: DataTypes.STRING(30),
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'AddressUser',
      tableName: 'addressusers',
    }
  );

  return AddressUser;
};
