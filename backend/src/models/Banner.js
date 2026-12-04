'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Banner extends Model {
    static associate() {}
  }

  Banner.init(
    {
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      statusId: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: 'S1',
      },
      image: {
        type: DataTypes.TEXT('long'),
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'Banner',
      tableName: 'banners',
    }
  );

  return Banner;
};
