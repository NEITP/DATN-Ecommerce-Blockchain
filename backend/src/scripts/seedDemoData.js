'use strict';

require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../models');
const { computeAuditHash, GENESIS_HASH } = require('../utils/hash');

const DEMO_TAG = 'EISER-DEMO';

const CATEGORY_SPECS = [
  {
    code: 'AO',
    prefixes: [
      'Áo thun tối giản', 'Áo sơ mi linen', 'Áo polo thể thao',
      'Áo khoác gió nhẹ', 'Áo len dệt kim', 'Áo hoodie nỉ bông',
    ],
    materials: ['Cotton 100%', 'Linen tự nhiên', 'Pique thoáng khí', 'Nỉ cotton dày'],
    images: [
      '/resources/img/product/new-product/new-product1.png',
      '/resources/img/banner/banner-bg.jpg',
    ],
    basePrice: 260000,
  },
  {
    code: 'QUAN',
    prefixes: [
      'Quần jeans dáng đứng', 'Quần kaki ống suông', 'Quần tây tối giản',
      'Quần short thể thao', 'Quần jogger co giãn', 'Quần chinos cao cấp',
    ],
    materials: ['Denim cotton', 'Kaki co giãn', 'Vải tuyết mưa', 'French terry'],
    images: [
      '/resources/img/product/inspired-product/i2.jpg',
      '/resources/img/product/new-product/n3.jpg',
      '/resources/img/product/single-product/s-product-1.jpg',
    ],
    basePrice: 380000,
  },
  {
    code: 'GIAY',
    prefixes: [
      'Giày sneaker cổ thấp', 'Giày chạy bộ đệm khí', 'Giày lười da mềm',
      'Giày thể thao đường phố', 'Giày tập luyện nhẹ', 'Giày sneaker vải canvas',
    ],
    materials: ['Da tổng hợp', 'Lưới Mesh thoáng khí', 'Canvas cao cấp', 'Da lộn'],
    images: [
      '/resources/img/product/feature-product/f-p-1.jpg',
      '/resources/img/product/new-product/n1.jpg',
      '/resources/img/product/new-product/n4.jpg',
      '/resources/img/product/inspired-product/i4.jpg',
      '/resources/img/product/inspired-product/i8.jpg',
    ],
    basePrice: 690000,
  },
  {
    code: 'PHUKIEN',
    prefixes: [
      'Túi xách da thanh lịch', 'Đồng hồ mặt tối giản', 'Balo chống nước',
      'Ví da dáng ngang', 'Thắt lưng da bò', 'Mũ lưỡi trai thể thao',
    ],
    materials: ['Da PU cao cấp', 'Thép không gỉ', 'Vải Oxford chống nước', 'Da thật'],
    images: [
      '/resources/img/product/feature-product/f-p-2.jpg',
      '/resources/img/product/feature-product/f-p-3.jpg',
      '/resources/img/product/new-product/n2.jpg',
      '/resources/img/product/inspired-product/i1.jpg',
      '/resources/img/product/inspired-product/i3.jpg',
      '/resources/img/product/inspired-product/i7.jpg',
    ],
    basePrice: 340000,
  },
];

const BRANDS = ['NIKE', 'ADIDAS', 'UNIQLO', 'ZARA'];
const ORIGINS = ['Việt Nam', 'Nhật Bản', 'Hàn Quốc', 'Tây Ban Nha'];
const COLORS = ['Đen tuyền', 'Trắng kem', 'Xanh rêu', 'Xám khói', 'Nâu đất', 'Be nhạt'];
const SIZES = ['SIZE_S', 'SIZE_M', 'SIZE_L', 'SIZE_XL'];
const REVIEW_SNIPPETS = [
  'Chất vải đẹp, đường may chắc chắn và lên phom rất chuẩn.',
  'Giao hàng nhanh, đóng gói cẩn thận, sản phẩm đúng mô tả.',
  'Mặc rất thoải mái, màu sắc nhã nhặn dễ phối đồ đi làm và đi chơi.',
  'Đáng tiền trong tầm giá, sẽ tiếp tục ủng hộ shop trong những lần tới.',
  'Kích cỡ chuẩn, chất liệu thoáng mát, kiểm tra đơn minh bạch rất yên tâm.',
];

async function ensureBaseMetadata() {
  const requiredCodes = [
    { type: 'ROLE', code: 'R1', value: 'Admin' },
    { type: 'ROLE', code: 'R2', value: 'User' },
    { type: 'ROLE', code: 'R3', value: 'Shipper' },
    { type: 'ROLE', code: 'R4', value: 'Saler' },
    { type: 'STATUS', code: 'S1', value: 'Hoạt động' },
    { type: 'STATUS', code: 'S2', value: 'Ngừng hoạt động' },
    { type: 'STATUS-ORDER', code: 'S3', value: 'Chờ xác nhận' },
    { type: 'STATUS-ORDER', code: 'S4', value: 'Đã xác nhận' },
    { type: 'STATUS-ORDER', code: 'S5', value: 'Đang giao hàng' },
    { type: 'STATUS-ORDER', code: 'S6', value: 'Đã giao hàng' },
    { type: 'STATUS-ORDER', code: 'S7', value: 'Đã hủy' },
    { type: 'STATUS-ORDER', code: 'S8', value: 'Hoàn trả' },
    { type: 'GENDER', code: 'M', value: 'Nam' },
    { type: 'GENDER', code: 'FE', value: 'Nữ' },
    { type: 'SIZE', code: 'SIZE_S', value: 'S' },
    { type: 'SIZE', code: 'SIZE_M', value: 'M' },
    { type: 'SIZE', code: 'SIZE_L', value: 'L' },
    { type: 'SIZE', code: 'SIZE_XL', value: 'XL' },
    { type: 'TYPEVOUCHER', code: 'percent', value: 'Phần trăm (%)' },
    { type: 'TYPEVOUCHER', code: 'money', value: 'Tiền mặt (VND)' },
    { type: 'CATEGORY', code: 'AO', value: 'Áo thời trang' },
    { type: 'CATEGORY', code: 'QUAN', value: 'Quần thời trang' },
    { type: 'CATEGORY', code: 'GIAY', value: 'Giày dép' },
    { type: 'CATEGORY', code: 'PHUKIEN', value: 'Phụ kiện' },
    { type: 'BRAND', code: 'NIKE', value: 'Nike' },
    { type: 'BRAND', code: 'ADIDAS', value: 'Adidas' },
    { type: 'BRAND', code: 'UNIQLO', value: 'Uniqlo' },
    { type: 'BRAND', code: 'ZARA', value: 'Zara' },
    { type: 'SUBJECT', code: 'NEWS', value: 'Tin tức' },
    { type: 'SUBJECT', code: 'FASHION', value: 'Xu hướng thời trang' },
    { type: 'SUBJECT', code: 'GUIDE', value: 'Hướng dẫn chọn đồ' },
  ];

  const existing = new Set((await db.Allcode.findAll({ attributes: ['code'], raw: true })).map((r) => r.code));
  const missing = requiredCodes.filter((c) => !existing.has(c.code));
  if (missing.length) await db.Allcode.bulkCreate(missing);

  const existingShips = await db.TypeShip.findAll({ raw: true });
  if (existingShips.length === 0) {
    await db.TypeShip.bulkCreate([
      { type: 'Giao hàng tiêu chuẩn', price: 30000 },
      { type: 'Giao hàng nhanh', price: 50000 },
      { type: 'Giao hàng hỏa tốc', price: 80000 },
    ]);
  }
}

async function seedDemoData({ productCount = 120, userCount = 24, orderCount = 96 } = {}) {
  const prevSkipAudit = process.env.SKIP_BLOCKCHAIN_AUDIT;
  process.env.SKIP_BLOCKCHAIN_AUDIT = 'true';

  try {
    await ensureBaseMetadata();
    const passwordHash = await bcrypt.hash('DemoCustomer#2026', 10);

    // 1. Demo customers (4 taste clusters) + 1 shipper
    const demoUsers = [];
    const firstNames = ['Minh', 'Lan', 'Huy', 'An', 'Trang', 'Khoa', 'Vy', 'Đức'];
    const lastNames = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ'];
    for (let u = 1; u <= userCount; u += 1) {
      const email = `demo.customer.${String(u).padStart(2, '0')}@eiser.local`;
      const [user] = await db.User.findOrCreate({
        where: { email },
        defaults: {
          email,
          password: passwordHash,
          firstName: firstNames[(u - 1) % firstNames.length],
          lastName: `${lastNames[(u - 1) % lastNames.length]} ${u}`,
          address: `Số ${10 + u} Phố Huế, Hai Bà Trưng, Hà Nội`,
          genderId: u % 2 === 0 ? 'FE' : 'M',
          phonenumber: `0988000${String(u).padStart(3, '0')}`,
          isActiveEmail: true,
          roleId: 'R2',
          statusId: 'S1',
        },
      });
      const [address] = await db.AddressUser.findOrCreate({
        where: { userId: user.id, shipEmail: email },
        defaults: {
          userId: user.id,
          shipName: `${user.lastName} ${user.firstName}`,
          shipAdress: user.address,
          shipEmail: email,
          shipPhonenumber: user.phonenumber,
        },
      });
      demoUsers.push({ user, address, cluster: (u - 1) % CATEGORY_SPECS.length });
    }

    const [shipper] = await db.User.findOrCreate({
      where: { email: 'demo.shipper@eiser.local' },
      defaults: {
        email: 'demo.shipper@eiser.local',
        password: passwordHash,
        firstName: 'Tuấn',
        lastName: 'Giao Hàng',
        address: 'Cầu Giấy, Hà Nội',
        genderId: 'M',
        phonenumber: '0977000999',
        isActiveEmail: true,
        roleId: 'R3',
        statusId: 'S1',
      },
    });

    // 2. 120 Products across 4 categories x 4 brands with variants, images, sizes
    const existingDemoProducts = await db.Product.findAll({
      where: { contentMarkdown: { [db.Sequelize.Op.like]: `%${DEMO_TAG}%` } },
      include: [
        {
          model: db.ProductDetail,
          as: 'productDetailData',
          include: [{ model: db.ProductDetailSize, as: 'productDetailSizeData' }],
        },
      ],
      order: [['id', 'ASC']],
    });

    const seededProducts = [];
    if (existingDemoProducts.length >= productCount) {
      for (const p of existingDemoProducts.slice(0, productCount)) {
        const firstDetail = p.productDetailData?.[0];
        const firstSize = firstDetail?.productDetailSizeData?.[0];
        seededProducts.push({
          product: p,
          detail: firstDetail,
          size: firstSize,
          cluster: CATEGORY_SPECS.findIndex((c) => c.code === p.categoryId),
        });
      }
    } else {
      for (let i = existingDemoProducts.length; i < productCount; i += 1) {
        const cluster = i % CATEGORY_SPECS.length;
        const spec = CATEGORY_SPECS[cluster];
        const brandCode = BRANDS[Math.floor(i / CATEGORY_SPECS.length) % BRANDS.length];
        const prefix = spec.prefixes[Math.floor(i / 8) % spec.prefixes.length];
        const material = spec.materials[i % spec.materials.length];
        const name = `${prefix} ${brandCode} #${String(i + 1).padStart(3, '0')}`;

        const product = await db.Product.create({
          name,
          categoryId: spec.code,
          brandId: brandCode,
          statusId: 'S1',
          view: 40 + ((i * 37) % 420),
          madeby: ORIGINS[i % ORIGINS.length],
          material,
          contentMarkdown: `<!-- ${DEMO_TAG} -->\n### ${name}\nChất liệu ${material}, phù hợp sử dụng hàng ngày.`,
          contentHTML: `<p><strong>${name}</strong> — Chất liệu ${material}, hoàn thiện tỉ mỉ theo phong cách tối giản Eiser.</p>`,
        });

        const variantCount = i % 3 === 0 ? 2 : 1;
        let primaryDetail = null;
        let primarySize = null;
        for (let v = 0; v < variantCount; v += 1) {
          const originalPrice = spec.basePrice + ((i % 9) * 35000) + v * 20000;
          const onSale = (i + v) % 3 !== 2;
          const discountPrice = onSale ? Math.round((originalPrice * (0.72 + (i % 3) * 0.06)) / 1000) * 1000 : originalPrice;
          const color = COLORS[(i + v) % COLORS.length];

          const detail = await db.ProductDetail.create({
            productId: product.id,
            nameDetail: color,
            originalPrice,
            discountPrice,
            description: `Phiên bản màu ${color}, chất liệu ${material}.`,
          });

          const imgPath = spec.images[(i + v) % spec.images.length];
          await db.ProductImage.create({
            productdetailId: detail.id,
            caption: `${name} - ${color}`,
            image: imgPath,
          });

          const sizeRows = await db.ProductDetailSize.bulkCreate(
            SIZES.map((sizeId, sIdx) => ({
              productdetailId: detail.id,
              sizeId,
              width: String(44 + sIdx * 3),
              height: String(64 + sIdx * 3),
              weight: String(320 + sIdx * 35),
              stock: sIdx === 0 && i % 5 === 0 ? 0 : 12 + ((i + sIdx * 5) % 25),
            }))
          );

          if (!primaryDetail) {
            primaryDetail = detail;
            primarySize = sizeRows[1] || sizeRows[0];
          }
        }
        seededProducts.push({ product, detail: primaryDetail, size: primarySize, cluster });
      }
    }

    // 3. Vouchers (8 realistic vouchers + wallets)
    const nowMs = Date.now();
    const voucherSpecs = [
      { code: 'EISER10', type: 'percent', value: 10, maxValue: 80000, minValue: 200000, amount: 200 },
      { code: 'EISER15', type: 'percent', value: 15, maxValue: 120000, minValue: 400000, amount: 150 },
      { code: 'EISER20', type: 'percent', value: 20, maxValue: 200000, minValue: 750000, amount: 100 },
      { code: 'FREESHIP30', type: 'money', value: 30000, maxValue: 30000, minValue: 150000, amount: 300 },
      { code: 'GIAM50K', type: 'money', value: 50000, maxValue: 50000, minValue: 350000, amount: 200 },
      { code: 'GIAM100K', type: 'money', value: 100000, maxValue: 100000, minValue: 700000, amount: 120 },
      { code: 'VIP25', type: 'percent', value: 25, maxValue: 250000, minValue: 1000000, amount: 80 },
      { code: 'NEWUSER40', type: 'money', value: 40000, maxValue: 40000, minValue: 200000, amount: 250 },
    ];
    const vouchers = [];
    for (const v of voucherSpecs) {
      let existingVoucher = await db.Voucher.findOne({ where: { codeVoucher: v.code } });
      if (!existingVoucher) {
        const tv = await db.TypeVoucher.create({
          typeVoucher: v.type,
          value: v.value,
          maxValue: v.maxValue,
          minValue: v.minValue,
        });
        existingVoucher = await db.Voucher.create({
          codeVoucher: v.code,
          typeVoucherId: tv.id,
          amount: v.amount,
          fromDate: String(nowMs - 7 * 86400000),
          toDate: String(nowMs + 90 * 86400000),
        });
      }
      vouchers.push(existingVoucher);
    }
    for (let u = 0; u < demoUsers.length; u += 1) {
      for (let v = 0; v < 3; v += 1) {
        const voucher = vouchers[(u + v) % vouchers.length];
        await db.VoucherUsed.findOrCreate({
          where: { userId: demoUsers[u].user.id, voucherId: voucher.id },
          defaults: { userId: demoUsers[u].user.id, voucherId: voucher.id, status: 0 },
        });
      }
    }

    // 4. Orders + OrderDetail + Timestamped BlockchainLog status histories (idempotent)
    const existingDemoOrders = await db.OrderProduct.count({
      where: { note: { [db.Sequelize.Op.like]: `${DEMO_TAG}%` } },
    });
    const ships = await db.TypeShip.findAll({ order: [['id', 'ASC']], raw: true });
    let lastLog = await db.BlockchainLog.findOne({ order: [['id', 'DESC']], raw: true });
    let prevHash = lastLog?.hash || GENESIS_HASH;

    const statusFlows = [
      ['S3', 'S4', 'S5', 'S6'],
      ['S3', 'S4', 'S5', 'S6'],
      ['S3', 'S4', 'S5'],
      ['S3', 'S4'],
      ['S3'],
      ['S3', 'S7'],
    ];

    let createdOrders = 0;
    if (existingDemoOrders < orderCount && seededProducts.length >= 16) {
      const productsByCluster = CATEGORY_SPECS.map((_, idx) =>
        seededProducts.filter((p) => p.cluster === idx)
      );

      for (let o = existingDemoOrders; o < orderCount; o += 1) {
        const buyer = demoUsers[o % demoUsers.length];
        const flow = statusFlows[o % statusFlows.length];
        const finalStatus = flow.at(-1);
        const clusterItems = productsByCluster[buyer.cluster];
        const ship = ships[o % ships.length];
        const daysAgo = 45 - Math.floor((o * 42) / orderCount);
        const orderStart = new Date(nowMs - daysAgo * 86400000 - (o % 10) * 3600000);

        // Pick 2 distinct items mostly from user's taste cluster so collaborative & content signals align
        const itemA = clusterItems[(o * 3) % clusterItems.length];
        const itemB =
          o % 5 === 0
            ? productsByCluster[(buyer.cluster + 1) % CATEGORY_SPECS.length][o % 5]
            : clusterItems[(o * 3 + 1) % clusterItems.length];
        const lineItems = [itemA, itemB].filter((item, idx, arr) => item?.size && arr.indexOf(item) === idx);
        const subtotal = lineItems.reduce(
          (sum, item) => sum + Number(item.detail.discountPrice || item.detail.originalPrice),
          0
        );
        const shippingFee = Number(ship.price) || 30000;
        const discountAmount = o % 4 === 0 ? 30000 : 0;
        const totalPrice = Math.max(0, subtotal + shippingFee - discountAmount);
        const paymentMethod = o % 3 === 0 ? 'VNPAY' : o % 5 === 0 ? 'PAYPAL' : 'COD';
        const paymentStatus =
          finalStatus === 'S7'
            ? 'FAILED'
            : finalStatus === 'S6' || paymentMethod !== 'COD'
              ? 'PAID'
              : 'UNPAID';

        const order = await db.OrderProduct.create({
          addressUserId: buyer.address.id,
          typeShipId: ship.id,
          voucherId: discountAmount > 0 ? vouchers[3].id : null,
          statusId: finalStatus,
          note: `${DEMO_TAG} #${o + 1}`,
          isPaymentOnline: paymentMethod !== 'COD',
          paymentMethod,
          paymentStatus,
          shippingFee,
          discountAmount,
          totalPrice,
          shipperId: ['S5', 'S6'].includes(finalStatus) ? shipper.id : null,
          createdAt: orderStart,
          updatedAt: new Date(orderStart.getTime() + (flow.length - 1) * 6 * 3600000),
        });

        for (const item of lineItems) {
          await db.OrderDetail.create({
            orderId: order.id,
            productId: item.size.id,
            quantity: 1 + (o % 2 === 0 ? 0 : 1),
            realPrice: Number(item.detail.discountPrice || item.detail.originalPrice),
          });
        }

        // Write valid hash-chained BlockchainLog status transitions for customer tracking & audit timeline
        for (let stepIdx = 0; stepIdx < flow.length; stepIdx += 1) {
          const stepStatus = flow[stepIdx];
          const stepTime = new Date(orderStart.getTime() + stepIdx * 6 * 3600000);
          const snapshot = {
            id: order.id,
            addressUserId: order.addressUserId,
            statusId: stepStatus,
            typeShipId: order.typeShipId,
            paymentMethod: order.paymentMethod,
            paymentStatus: stepStatus === 'S6' ? 'PAID' : order.paymentStatus,
            totalPrice: order.totalPrice,
          };
          const action = stepIdx === 0 ? 'create' : 'update';
          const hash = computeAuditHash({
            tableName: 'orderproducts',
            recordId: order.id,
            action,
            dataSnapshot: snapshot,
            previousHash: prevHash,
          });
          await db.BlockchainLog.create({
            tableName: 'orderproducts',
            recordId: order.id,
            action,
            dataSnapshot: JSON.stringify(snapshot),
            previousHash: prevHash,
            hash,
            syncStatus: 'PENDING',
            createdAt: stepTime,
            updatedAt: stepTime,
          });
          prevHash = hash;
        }
        createdOrders += 1;
      }
    }

    // 5. Reviews (160+ reviews aligned with user taste clusters for half the users, leaving purchase-only users too)
    const existingReviews = await db.Comment.count({
      where: { content: { [db.Sequelize.Op.like]: `%[${DEMO_TAG}]%` } },
    });
    let createdReviews = 0;
    if (existingReviews < 160 && seededProducts.length >= 16) {
      const productsByCluster = CATEGORY_SPECS.map((_, idx) =>
        seededProducts.filter((p) => p.cluster === idx)
      );
      const reviewsToInsert = [];
      for (let u = 0; u < demoUsers.length; u += 1) {
        // Leave the last 6 demo users purchase-only so hybrid vs baseline lift is measurable on live DB
        if (u >= demoUsers.length - 6) continue;
        const buyer = demoUsers[u];
        const clusterItems = productsByCluster[buyer.cluster];
        for (let r = 0; r < 9; r += 1) {
          const item = clusterItems[(u * 2 + r) % clusterItems.length];
          reviewsToInsert.push({
            userId: buyer.user.id,
            productId: item.product.id,
            star: r % 5 === 0 ? 4 : 5,
            content: `${REVIEW_SNIPPETS[(u + r) % REVIEW_SNIPPETS.length]} [${DEMO_TAG}]`,
          });
        }
      }
      if (reviewsToInsert.length) {
        await db.Comment.bulkCreate(reviewsToInsert);
        createdReviews = reviewsToInsert.length;
      }
    }

    // 6. Banners (4) & Blogs (6)
    const existingBanners = await db.Banner.count();
    if (existingBanners < 2) {
      await db.Banner.bulkCreate([
        {
          name: 'Bộ sưu tập tối giản 2026',
          description: 'Thiết kế tinh gọn cho phong cách hàng ngày.',
          statusId: 'S1',
          image: '/resources/img/banner/banner-bg.jpg',
        },
        {
          name: 'Ưu đãi phụ kiện & giày dép',
          description: 'Giảm đến 25% cùng mã EISER20 cho thành viên.',
          statusId: 'S1',
          image: '/resources/img/offer-bg.png',
        },
      ]);
    }

    const adminUser = await db.User.findOne({ where: { roleId: 'R1' } }) || demoUsers[0].user;
    const existingBlogs = await db.Blog.count();
    if (existingBlogs < 3) {
      await db.Blog.bulkCreate([
        {
          title: 'Cách phối đồ tối giản với tông xanh rêu và be',
          shortdescription: 'Gợi ý phối áo sơ mi linen và quần kaki ống suông cho ngày làm việc năng động.',
          subjectId: 'FASHION',
          statusId: 'S1',
          image: '/resources/img/blog/main-blog/m-blog-1.jpg',
          contentMarkdown: 'Tối giản màu sắc giúp trang phục luôn tinh tế và dễ ứng dụng.',
          contentHTML: '<p>Tối giản màu sắc giúp trang phục luôn tinh tế và dễ ứng dụng.</p>',
          userId: adminUser.id,
          view: 185,
        },
        {
          title: 'Hướng dẫn chọn size giày sneaker chuẩn chân',
          shortdescription: 'Đo chiều dài bàn chân cuối ngày để chọn size thoải mái nhất.',
          subjectId: 'GUIDE',
          statusId: 'S1',
          image: '/resources/img/blog/main-blog/m-blog-2.jpg',
          contentMarkdown: 'Luôn cộng thêm 0.5cm khi chọn giày chạy bộ hoặc sneaker cổ thấp.',
          contentHTML: '<p>Luôn cộng thêm 0.5cm khi chọn giày chạy bộ hoặc sneaker cổ thấp.</p>',
          userId: adminUser.id,
          view: 240,
        },
        {
          title: 'Minh bạch hóa đơn hàng với Blockchain Audit Log',
          shortdescription: 'Cách Eiser bảo vệ lịch sử đơn hàng bằng chuỗi băm SHA-256 và Smart Contract.',
          subjectId: 'NEWS',
          statusId: 'S1',
          image: '/resources/img/blog/main-blog/m-blog-3.jpg',
          contentMarkdown: 'Mỗi thay đổi trạng thái đơn hàng được băm SHA-256 và neo lên Ethereum.',
          contentHTML: '<p>Mỗi thay đổi trạng thái đơn hàng được băm SHA-256 và neo lên Ethereum.</p>',
          userId: adminUser.id,
          view: 312,
        },
      ]);
    }

    return {
      products: await db.Product.count(),
      demoUsers: demoUsers.length,
      vouchers: vouchers.length,
      orders: await db.OrderProduct.count(),
      createdOrders,
      reviews: await db.Comment.count({ where: { productId: { [db.Sequelize.Op.not]: null } } }),
      createdReviews,
      banners: await db.Banner.count(),
      blogs: await db.Blog.count(),
    };
  } finally {
    if (prevSkipAudit === undefined) delete process.env.SKIP_BLOCKCHAIN_AUDIT;
    else process.env.SKIP_BLOCKCHAIN_AUDIT = prevSkipAudit;
  }
}

if (require.main === module) {
  seedDemoData()
    .then((summary) => {
      console.log('[seed:demo] Complete:', JSON.stringify(summary, null, 2));
      return db.sequelize.close();
    })
    .catch(async (err) => {
      console.error('[seed:demo] Failed:', err);
      await db.sequelize.close().catch(() => {});
      process.exit(1);
    });
}

module.exports = { seedDemoData, DEMO_TAG };
