'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Comment extends Model {
    static associate(models) {
      Comment.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
      Comment.belongsTo(models.Product, { foreignKey: 'productId', as: 'productData' });
      Comment.belongsTo(models.Blog, { foreignKey: 'blogId', as: 'blogData' });
      Comment.hasMany(models.Comment, { foreignKey: 'parentId', as: 'childComment' });
    }
  }

  Comment.init(
    {
      content: {
        type: DataTypes.TEXT('long'),
        allowNull: false,
      },
      parentId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      productId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      blogId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      star: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      image: {
        type: DataTypes.TEXT('long'),
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'Comment',
      tableName: 'comments',
    }
  );

  return Comment;
};
