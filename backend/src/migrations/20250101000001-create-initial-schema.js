'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. allcodes
    await queryInterface.createTable('allcodes', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      type: { type: Sequelize.STRING(100), allowNull: false },
      value: { type: Sequelize.STRING(255), allowNull: false },
      code: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('allcodes', ['type'], { name: 'idx_allcodes_type' });

    // 2. users
    await queryInterface.createTable('users', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      email: { type: Sequelize.STRING(255), allowNull: false, unique: true },
      password: { type: Sequelize.STRING(255), allowNull: false },
      firstName: { type: Sequelize.STRING(100), allowNull: true },
      lastName: { type: Sequelize.STRING(100), allowNull: true },
      address: { type: Sequelize.STRING(500), allowNull: true },
      genderId: { type: Sequelize.STRING(50), allowNull: true },
      phonenumber: { type: Sequelize.STRING(30), allowNull: true },
      image: { type: Sequelize.TEXT('long'), allowNull: true },
      dob: { type: Sequelize.STRING(50), allowNull: true },
      isActiveEmail: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      roleId: { type: Sequelize.STRING(50), allowNull: false, defaultValue: 'R2' },
      statusId: { type: Sequelize.STRING(50), allowNull: false, defaultValue: 'S1' },
      usertoken: { type: Sequelize.STRING(255), allowNull: true },
      verifyEmailToken: { type: Sequelize.STRING(255), allowNull: true },
      verifyEmailExpiresAt: { type: Sequelize.DATE, allowNull: true },
      resetPasswordToken: { type: Sequelize.STRING(255), allowNull: true },
      resetPasswordExpiresAt: { type: Sequelize.DATE, allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('users', ['phonenumber'], { name: 'idx_users_phonenumber' });
    await queryInterface.addIndex('users', ['roleId', 'statusId'], { name: 'idx_users_role_status' });

    // 3. addressusers
    await queryInterface.createTable('addressusers', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      shipName: { type: Sequelize.STRING(255), allowNull: true },
      shipAdress: { type: Sequelize.STRING(500), allowNull: true },
      shipEmail: { type: Sequelize.STRING(255), allowNull: true },
      shipPhonenumber: { type: Sequelize.STRING(30), allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('addressusers', ['userId'], { name: 'idx_addressusers_userId' });

    // 4. products
    await queryInterface.createTable('products', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      name: { type: Sequelize.STRING(255), allowNull: false },
      contentHTML: { type: Sequelize.TEXT('long'), allowNull: true },
      contentMarkdown: { type: Sequelize.TEXT('long'), allowNull: true },
      statusId: { type: Sequelize.STRING(50), allowNull: false, defaultValue: 'S1' },
      categoryId: { type: Sequelize.STRING(100), allowNull: true },
      view: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      madeby: { type: Sequelize.STRING(255), allowNull: true },
      material: { type: Sequelize.STRING(255), allowNull: true },
      brandId: { type: Sequelize.STRING(100), allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('products', ['statusId', 'categoryId', 'brandId'], { name: 'idx_products_filter' });
    await queryInterface.addIndex('products', ['view'], { name: 'idx_products_view' });

    // 5. productdetails
    await queryInterface.createTable('productdetails', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      productId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'products', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      nameDetail: { type: Sequelize.STRING(255), allowNull: false },
      originalPrice: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      discountPrice: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      description: { type: Sequelize.TEXT('long'), allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('productdetails', ['productId'], { name: 'idx_productdetails_productId' });

    // 6. productdetailsizes
    await queryInterface.createTable('productdetailsizes', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      productdetailId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'productdetails', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      width: { type: Sequelize.STRING(100), allowNull: true },
      height: { type: Sequelize.STRING(100), allowNull: true },
      weight: { type: Sequelize.STRING(100), allowNull: true },
      sizeId: { type: Sequelize.STRING(100), allowNull: true },
      stock: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('productdetailsizes', ['productdetailId'], { name: 'idx_productdetailsizes_detailId' });

    // 7. productimages
    await queryInterface.createTable('productimages', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      caption: { type: Sequelize.STRING(255), allowNull: true },
      productdetailId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'productdetails', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      image: { type: Sequelize.TEXT('long'), allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('productimages', ['productdetailId'], { name: 'idx_productimages_detailId' });

    // 8. banners
    await queryInterface.createTable('banners', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      name: { type: Sequelize.STRING(255), allowNull: false },
      statusId: { type: Sequelize.STRING(50), allowNull: false, defaultValue: 'S1' },
      image: { type: Sequelize.TEXT('long'), allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 9. blogs
    await queryInterface.createTable('blogs', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      shortdescription: { type: Sequelize.TEXT('long'), allowNull: true },
      title: { type: Sequelize.STRING(255), allowNull: false },
      subjectId: { type: Sequelize.STRING(100), allowNull: true },
      statusId: { type: Sequelize.STRING(50), allowNull: false, defaultValue: 'S1' },
      image: { type: Sequelize.TEXT('long'), allowNull: true },
      contentMarkdown: { type: Sequelize.TEXT('long'), allowNull: true },
      contentHTML: { type: Sequelize.TEXT('long'), allowNull: true },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      view: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('blogs', ['statusId', 'subjectId'], { name: 'idx_blogs_filter' });

    // 10. comments
    await queryInterface.createTable('comments', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      content: { type: Sequelize.TEXT('long'), allowNull: false },
      parentId: { type: Sequelize.INTEGER, allowNull: true },
      productId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'products', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      blogId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'blogs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      star: { type: Sequelize.INTEGER, allowNull: true },
      image: { type: Sequelize.TEXT('long'), allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('comments', ['productId'], { name: 'idx_comments_productId' });
    await queryInterface.addIndex('comments', ['blogId'], { name: 'idx_comments_blogId' });
    await queryInterface.addIndex('comments', ['parentId'], { name: 'idx_comments_parentId' });

    // 11. typeships
    await queryInterface.createTable('typeships', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      type: { type: Sequelize.STRING(255), allowNull: false },
      price: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 12. typevouchers
    await queryInterface.createTable('typevouchers', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      typeVoucher: { type: Sequelize.STRING(100), allowNull: false },
      value: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      maxValue: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      minValue: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 13. vouchers
    await queryInterface.createTable('vouchers', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      fromDate: { type: Sequelize.STRING(100), allowNull: false },
      toDate: { type: Sequelize.STRING(100), allowNull: false },
      typeVoucherId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'typevouchers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      amount: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      codeVoucher: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 14. voucheruseds
    await queryInterface.createTable('voucheruseds', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      voucherId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'vouchers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      status: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('voucheruseds', ['voucherId', 'userId'], {
      unique: true,
      name: 'uq_voucheruseds_voucher_user',
    });

    // 15. shopcarts
    await queryInterface.createTable('shopcarts', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      productdetailsizeId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'productdetailsizes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      quantity: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      statusId: { type: Sequelize.STRING(50), allowNull: false, defaultValue: '0' },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('shopcarts', ['userId', 'statusId'], { name: 'idx_shopcarts_user_status' });

    // 16. orderproducts
    await queryInterface.createTable('orderproducts', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      addressUserId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'addressusers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      statusId: { type: Sequelize.STRING(50), allowNull: false, defaultValue: 'S3' },
      typeShipId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'typeships', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      voucherId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'vouchers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      note: { type: Sequelize.TEXT, allowNull: true },
      isPaymentOnline: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      paymentMethod: {
        type: Sequelize.ENUM('COD', 'PAYPAL', 'VNPAY'),
        allowNull: false,
        defaultValue: 'COD',
      },
      paymentStatus: {
        type: Sequelize.ENUM('UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED'),
        allowNull: false,
        defaultValue: 'UNPAID',
      },
      totalPrice: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      shippingFee: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      discountAmount: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      txnRef: { type: Sequelize.STRING(100), allowNull: true, unique: true },
      paypalOrderId: { type: Sequelize.STRING(100), allowNull: true },
      shipperId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      image: { type: Sequelize.TEXT('long'), allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('orderproducts', ['statusId', 'updatedAt'], { name: 'idx_orderproducts_status_updated' });
    await queryInterface.addIndex('orderproducts', ['shipperId'], { name: 'idx_orderproducts_shipperId' });
    await queryInterface.addIndex('orderproducts', ['paypalOrderId'], { name: 'idx_orderproducts_paypalOrderId' });

    // 17. orderdetails
    await queryInterface.createTable('orderdetails', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      orderId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'orderproducts', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      productId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'productdetailsizes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      quantity: { type: Sequelize.INTEGER, allowNull: false },
      realPrice: { type: Sequelize.BIGINT, allowNull: false },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('orderdetails', ['orderId'], { name: 'idx_orderdetails_orderId' });
    await queryInterface.addIndex('orderdetails', ['productId'], { name: 'idx_orderdetails_productId' });

    // 18. suppliers
    await queryInterface.createTable('suppliers', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      name: { type: Sequelize.STRING(255), allowNull: false },
      address: { type: Sequelize.STRING(500), allowNull: true },
      phonenumber: { type: Sequelize.STRING(30), allowNull: true },
      email: { type: Sequelize.STRING(255), allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 19. receipts
    await queryInterface.createTable('receipts', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      supplierId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'suppliers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 20. receiptdetails
    await queryInterface.createTable('receiptdetails', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      receiptId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'receipts', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      productDetailSizeId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'productdetailsizes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      quantity: { type: Sequelize.INTEGER, allowNull: false },
      price: { type: Sequelize.BIGINT, allowNull: false },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('receiptdetails', ['receiptId'], { name: 'idx_receiptdetails_receiptId' });
    await queryInterface.addIndex('receiptdetails', ['productDetailSizeId'], { name: 'idx_receiptdetails_sizeId' });

    // 21. roommessages
    await queryInterface.createTable('roommessages', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      userOne: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      userTwo: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('roommessages', ['userOne', 'userTwo'], { name: 'idx_roommessages_users' });

    // 22. messages
    await queryInterface.createTable('messages', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      text: { type: Sequelize.TEXT('long'), allowNull: false },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      roomId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'roommessages', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      unRead: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('messages', ['roomId', 'createdAt'], { name: 'idx_messages_room_created' });

    // 23. blockchainlogs
    await queryInterface.createTable('blockchainlogs', {
      id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
      tableName: { type: Sequelize.STRING(64), allowNull: false },
      recordId: { type: Sequelize.INTEGER, allowNull: false },
      action: { type: Sequelize.ENUM('create', 'update', 'delete'), allowNull: false },
      dataSnapshot: { type: Sequelize.TEXT('long'), allowNull: true },
      hash: { type: Sequelize.STRING(66), allowNull: false, unique: true },
      previousHash: { type: Sequelize.STRING(66), allowNull: false },
      txHash: { type: Sequelize.STRING(66), allowNull: true },
      blockHash: { type: Sequelize.STRING(66), allowNull: true },
      blockNumber: { type: Sequelize.INTEGER, allowNull: true },
      onChainLogId: { type: Sequelize.INTEGER, allowNull: true },
      senderAddress: { type: Sequelize.STRING(64), allowNull: true },
      syncStatus: {
        type: Sequelize.ENUM('PENDING', 'SYNCED', 'FAILED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      errorMessage: { type: Sequelize.TEXT, allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('blockchainlogs', ['syncStatus', 'id'], { name: 'idx_blockchainlogs_sync' });
    await queryInterface.addIndex('blockchainlogs', ['tableName', 'recordId'], { name: 'idx_blockchainlogs_target' });
  },

  async down(queryInterface) {
    const tablesInReverseOrder = [
      'blockchainlogs',
      'messages',
      'roommessages',
      'receiptdetails',
      'receipts',
      'suppliers',
      'orderdetails',
      'orderproducts',
      'shopcarts',
      'voucheruseds',
      'vouchers',
      'typevouchers',
      'typeships',
      'comments',
      'blogs',
      'banners',
      'productimages',
      'productdetailsizes',
      'productdetails',
      'products',
      'addressusers',
      'users',
      'allcodes',
    ];

    for (const table of tablesInReverseOrder) {
      await queryInterface.dropTable(table);
    }
  },
};
