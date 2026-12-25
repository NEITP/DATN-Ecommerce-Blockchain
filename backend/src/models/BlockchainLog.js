'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class BlockchainLog extends Model {
    static associate() {}
  }

  BlockchainLog.init(
    {
      id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      tableName: {
        type: DataTypes.STRING(64),
        allowNull: false,
      },
      recordId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      action: {
        type: DataTypes.ENUM('create', 'update', 'delete'),
        allowNull: false,
      },
      dataSnapshot: {
        type: DataTypes.TEXT('long'),
        allowNull: true,
      },
      hash: {
        type: DataTypes.STRING(66),
        allowNull: false,
      },
      previousHash: {
        type: DataTypes.STRING(66),
        allowNull: false,
      },
      txHash: {
        type: DataTypes.STRING(66),
        allowNull: true,
      },
      gasUsed: DataTypes.BIGINT,
      gasPriceWei: DataTypes.DECIMAL(30, 0),
      syncedAt: DataTypes.DATE(3),
      blockHash: {
        type: DataTypes.STRING(66),
        allowNull: true,
      },
      blockNumber: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      onChainLogId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      senderAddress: {
        type: DataTypes.STRING(64),
        allowNull: true,
      },
      syncStatus: {
        type: DataTypes.ENUM('PENDING', 'SYNCED', 'FAILED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      errorMessage: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'BlockchainLog',
      tableName: 'blockchainlogs',
    }
  );

  return BlockchainLog;
};
