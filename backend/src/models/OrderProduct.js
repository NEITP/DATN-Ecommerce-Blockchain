'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class OrderProduct extends Model {
    static associate(models) {
      OrderProduct.belongsTo(models.AddressUser, { foreignKey: 'addressUserId', as: 'addressUser' });
      OrderProduct.belongsTo(models.TypeShip, { foreignKey: 'typeShipId', targetKey: 'id', as: 'typeShipData' });
      OrderProduct.belongsTo(models.Voucher, { foreignKey: 'voucherId', targetKey: 'id', as: 'voucherData' });
      OrderProduct.belongsTo(models.Allcode, { foreignKey: 'statusId', targetKey: 'code', as: 'statusOrderData', constraints: false });
      OrderProduct.belongsTo(models.User, { foreignKey: 'shipperId', as: 'shipperData' });
      OrderProduct.hasMany(models.OrderDetail, { foreignKey: 'orderId', as: 'orderDetail' });
    }
  }

  OrderProduct.init(
    {
      addressUserId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      statusId: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: 'S3',
      },
      typeShipId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      voucherId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      note: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      isPaymentOnline: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      paymentMethod: {
        type: DataTypes.ENUM('COD', 'PAYPAL', 'VNPAY'),
        allowNull: false,
        defaultValue: 'COD',
      },
      paymentStatus: {
        type: DataTypes.ENUM('UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED'),
        allowNull: false,
        defaultValue: 'UNPAID',
      },
      totalPrice: {
        type: DataTypes.BIGINT,
        allowNull: false,
        defaultValue: 0,
      },
      shippingFee: {
        type: DataTypes.BIGINT,
        allowNull: false,
        defaultValue: 0,
      },
      discountAmount: {
        type: DataTypes.BIGINT,
        allowNull: false,
        defaultValue: 0,
      },
      txnRef: {
        type: DataTypes.STRING(100),
        allowNull: true,
        unique: true,
      },
      paypalOrderId: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      shipperId: {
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
      modelName: 'OrderProduct',
      tableName: 'orderproducts',
    }
  );

  return OrderProduct;
};
