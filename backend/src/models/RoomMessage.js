'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class RoomMessage extends Model {
    static associate(models) {
      RoomMessage.belongsTo(models.User, { foreignKey: 'userOne', as: 'userOneData' });
      RoomMessage.belongsTo(models.User, { foreignKey: 'userTwo', as: 'userTwoData' });
      RoomMessage.hasMany(models.Message, { foreignKey: 'roomId', as: 'messageData' });
    }
  }

  RoomMessage.init(
    {
      userOne: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      userTwo: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'RoomMessage',
      tableName: 'roommessages',
    }
  );

  return RoomMessage;
};
