'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class TypeShip extends Model {
    static associate(models) {
      TypeShip.hasMany(models.OrderProduct, { foreignKey: 'typeShipId', as: 'typeShipData' });
    }
  }

  TypeShip.init(
    {
      type: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      price: {
        type: DataTypes.BIGINT,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: 'TypeShip',
      tableName: 'typeships',
    }
  );

  return TypeShip;
};
