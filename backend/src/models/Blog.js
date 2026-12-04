'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Blog extends Model {
    static associate(models) {
      Blog.belongsTo(models.Allcode, { foreignKey: 'subjectId', targetKey: 'code', as: 'subjectData', constraints: false });
      Blog.belongsTo(models.User, { foreignKey: 'userId', as: 'userData' });
      Blog.hasMany(models.Comment, { foreignKey: 'blogId', as: 'commentData' });
    }
  }

  Blog.init(
    {
      shortdescription: {
        type: DataTypes.TEXT('long'),
        allowNull: true,
      },
      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      subjectId: {
        type: DataTypes.STRING(100),
        allowNull: true,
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
      contentMarkdown: {
        type: DataTypes.TEXT('long'),
        allowNull: true,
      },
      contentHTML: {
        type: DataTypes.TEXT('long'),
        allowNull: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      view: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: 'Blog',
      tableName: 'blogs',
    }
  );

  return Blog;
};
