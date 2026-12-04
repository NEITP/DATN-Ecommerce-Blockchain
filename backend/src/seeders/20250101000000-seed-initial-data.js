'use strict';

require('dotenv').config();
const bcrypt = require('bcryptjs');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    const allcodes = [
      // Roles
      { type: 'ROLE', code: 'R1', value: 'Admin' },
      { type: 'ROLE', code: 'R2', value: 'User' },
      { type: 'ROLE', code: 'R3', value: 'Shipper' },
      { type: 'ROLE', code: 'R4', value: 'Saler' },

      // General Status
      { type: 'STATUS', code: 'S1', value: 'Hoạt động' },
      { type: 'STATUS', code: 'S2', value: 'Ngừng hoạt động' },

      // Order Status
      { type: 'STATUS-ORDER', code: 'S3', value: 'Chờ xác nhận' },
      { type: 'STATUS-ORDER', code: 'S4', value: 'Đã xác nhận' },
      { type: 'STATUS-ORDER', code: 'S5', value: 'Đang giao hàng' },
      { type: 'STATUS-ORDER', code: 'S6', value: 'Đã giao hàng' },
      { type: 'STATUS-ORDER', code: 'S7', value: 'Đã hủy' },
      { type: 'STATUS-ORDER', code: 'S8', value: 'Hoàn trả' },

      // Gender
      { type: 'GENDER', code: 'M', value: 'Nam' },
      { type: 'GENDER', code: 'FE', value: 'Nữ' },
      { type: 'GENDER', code: 'O', value: 'Khác' },

      // Sizes
      { type: 'SIZE', code: 'SIZE_S', value: 'S' },
      { type: 'SIZE', code: 'SIZE_M', value: 'M' },
      { type: 'SIZE', code: 'SIZE_L', value: 'L' },
      { type: 'SIZE', code: 'SIZE_XL', value: 'XL' },
      { type: 'SIZE', code: 'SIZE_XXL', value: 'XXL' },

      // Voucher Types
      { type: 'TYPEVOUCHER', code: 'percent', value: 'Phần trăm (%)' },
      { type: 'TYPEVOUCHER', code: 'money', value: 'Tiền mặt (VND)' },

      // Sample Categories
      { type: 'CATEGORY', code: 'AO', value: 'Áo thời trang' },
      { type: 'CATEGORY', code: 'QUAN', value: 'Quần thời trang' },
      { type: 'CATEGORY', code: 'GIAY', value: 'Giày dép' },
      { type: 'CATEGORY', code: 'PHUKIEN', value: 'Phụ kiện' },

      // Sample Brands
      { type: 'BRAND', code: 'NIKE', value: 'Nike' },
      { type: 'BRAND', code: 'ADIDAS', value: 'Adidas' },
      { type: 'BRAND', code: 'UNIQLO', value: 'Uniqlo' },
      { type: 'BRAND', code: 'ZARA', value: 'Zara' },

      // Sample Blog Subjects
      { type: 'SUBJECT', code: 'NEWS', value: 'Tin tức' },
      { type: 'SUBJECT', code: 'FASHION', value: 'Xu hướng thời trang' },
      { type: 'SUBJECT', code: 'GUIDE', value: 'Hướng dẫn chọn đồ' },
    ];

    const [existingCodes] = await queryInterface.sequelize.query('SELECT code FROM allcodes');
    const existingCodeSet = new Set(existingCodes.map((r) => r.code));
    const missingCodes = allcodes
      .filter((row) => !existingCodeSet.has(row.code))
      .map((row) => ({ ...row, createdAt: now, updatedAt: now }));

    if (missingCodes.length > 0) {
      await queryInterface.bulkInsert('allcodes', missingCodes);
    }

    // Seed sample shipping methods
    const [existingShips] = await queryInterface.sequelize.query('SELECT type FROM typeships');
    const existingShipSet = new Set(existingShips.map((r) => r.type));
    const sampleShips = [
      { type: 'Giao hàng tiêu chuẩn', price: 30000 },
      { type: 'Giao hàng nhanh', price: 50000 },
      { type: 'Giao hàng hỏa tốc', price: 80000 },
    ]
      .filter((s) => !existingShipSet.has(s.type))
      .map((s) => ({ ...s, createdAt: now, updatedAt: now }));

    if (sampleShips.length > 0) {
      await queryInterface.bulkInsert('typeships', sampleShips);
    }

    // Seed initial Admin user (idempotent)
    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@datn.local';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';
    const chatAdminEmail = process.env.SEED_CHAT_ADMIN_EMAIL || 'chat@gmail.com';

    const [existingUsers] = await queryInterface.sequelize.query(
      'SELECT email FROM users WHERE email IN (?, ?)',
      { replacements: [adminEmail, chatAdminEmail] }
    );
    const existingEmails = new Set(existingUsers.map((u) => u.email));

    const usersToInsert = [];
    if (!existingEmails.has(adminEmail)) {
      usersToInsert.push({
        email: adminEmail,
        password: await bcrypt.hash(adminPassword, 10),
        firstName: 'System',
        lastName: 'Admin',
        address: 'Hanoi, Vietnam',
        genderId: 'M',
        phonenumber: '0900000001',
        isActiveEmail: true,
        roleId: 'R1',
        statusId: 'S1',
        createdAt: now,
        updatedAt: now,
      });
    }

    if (!existingEmails.has(chatAdminEmail) && chatAdminEmail !== adminEmail) {
      usersToInsert.push({
        email: chatAdminEmail,
        password: await bcrypt.hash(adminPassword, 10),
        firstName: 'Support',
        lastName: 'Staff',
        address: 'Hanoi, Vietnam',
        genderId: 'M',
        phonenumber: '0900000002',
        isActiveEmail: true,
        roleId: 'R4',
        statusId: 'S1',
        createdAt: now,
        updatedAt: now,
      });
    }

    if (usersToInsert.length > 0) {
      await queryInterface.bulkInsert('users', usersToInsert);
    }
  },

  async down(queryInterface) {
    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@datn.local';
    const chatAdminEmail = process.env.SEED_CHAT_ADMIN_EMAIL || 'chat@gmail.com';

    await queryInterface.bulkDelete('users', { email: [adminEmail, chatAdminEmail] });
    await queryInterface.bulkDelete('typeships', {
      type: ['Giao hàng tiêu chuẩn', 'Giao hàng nhanh', 'Giao hàng hỏa tốc'],
    });
    await queryInterface.bulkDelete('allcodes', null, {});
  },
};
