'use strict';

const express = require('express');
const {
  verifyTokenUser,
  verifyTokenAdmin,
  verifyTokenSuperAdmin,
  verifyTokenShipper,
  optionalAuth,
} = require('../middlewares/auth');
const { authRateLimiter } = require('../middlewares/rateLimiter');
const { uploadImageMiddleware } = require('../config/upload');

const healthController = require('../controllers/healthController');
const uploadController = require('../controllers/uploadController');
const userController = require('../controllers/userController');
const allcodeController = require('../controllers/allcodeController');
const productController = require('../controllers/productController');
const bannerController = require('../controllers/bannerController');
const blogController = require('../controllers/blogController');
const typeshipController = require('../controllers/typeshipController');
const voucherController = require('../controllers/voucherController');
const commentController = require('../controllers/commentController');
const shopCartController = require('../controllers/shopCartController');
const orderController = require('../controllers/orderController');
const addressUserController = require('../controllers/addressUserController');
const messageController = require('../controllers/messageController');
const statisticController = require('../controllers/statisticController');
const supplierController = require('../controllers/supplierController');
const receiptController = require('../controllers/receiptController');
const blockchainLogController = require('../controllers/blockchainLogController');
const { buildOpenApiSpec } = require('../docs/openapi');
const { SWAGGER_HTML, SWAGGER_UI_JS } = require('../docs/swaggerUi');

const router = express.Router();

// ==================== OPENAPI / SWAGGER DOCS ====================
let cachedOpenApiSpec = null;
router.get('/docs', (_req, res) => res.type('html').send(SWAGGER_HTML));
router.get('/docs/ui.js', (_req, res) => res.type('application/javascript').send(SWAGGER_UI_JS));
router.get('/docs/openapi.json', (_req, res) => {
  if (!cachedOpenApiSpec) cachedOpenApiSpec = buildOpenApiSpec(router);
  return res.json(cachedOpenApiSpec);
});

// ==================== HEALTH & UPLOAD ====================
router.get('/health', healthController.getHealth);
router.post(
  '/upload',
  verifyTokenUser,
  uploadImageMiddleware.single('file'),
  uploadController.handleUploadImage
);

// ==================== USER & AUTH ====================
router.post('/create-new-user', authRateLimiter, optionalAuth, userController.handleCreateNewUser);
router.post('/login', authRateLimiter, userController.handleLogin);
router.post('/auth/social-login', authRateLimiter, userController.handleSocialLogin);
router.post('/auth/register-phone', authRateLimiter, userController.handleRegisterPhone);
router.put('/update-user', verifyTokenUser, userController.handleUpdateUser);
router.delete('/delete-user', verifyTokenSuperAdmin, userController.handleDeleteUser);
router.post('/changepassword', verifyTokenUser, userController.handleChangePassword);
router.get('/get-all-user', verifyTokenAdmin, userController.getAllUser);
router.get('/get-detail-user-by-id', verifyTokenUser, userController.getDetailUserById);
router.get('/get-detail-user-by-email', verifyTokenAdmin, userController.getDetailUserByEmail);
router.post('/send-verify-email', verifyTokenUser, authRateLimiter, userController.handleSendVerifyEmailUser);
router.post('/verify-email', verifyTokenUser, userController.handleVerifyEmailUser);
router.post('/send-forgotpassword-email', authRateLimiter, userController.handleSendEmailForgotPassword);
router.post('/forgotpassword-email', authRateLimiter, userController.handleForgotPassword);
router.get('/check-phonenumber-email', authRateLimiter, userController.checkPhonenumberEmail);

// ==================== ALLCODE ====================
router.post('/create-new-all-code', verifyTokenAdmin, allcodeController.handleCreateNewAllCode);
router.put('/update-all-code', verifyTokenAdmin, allcodeController.handleUpdateAllCode);
router.delete('/delete-all-code', verifyTokenAdmin, allcodeController.handleDeleteAllCode);
router.get('/get-all-code', allcodeController.getAllCodeService);
router.get('/get-list-allcode', allcodeController.getListAllCodeService);
router.get('/get-detail-all-code-by-id', allcodeController.getDetailAllCodeById);
router.get('/get-all-category-blog', allcodeController.getAllCategoryBlog);

// ==================== PRODUCT ====================
router.post('/create-new-product', verifyTokenAdmin, productController.createNewProduct);
router.put('/update-product', verifyTokenAdmin, productController.updateProduct);
router.get('/get-all-product-admin', verifyTokenAdmin, productController.getAllProductAdmin);
router.get('/get-all-product-user', productController.getAllProductUser);
router.post('/unactive-product', verifyTokenAdmin, productController.UnactiveProduct);
router.post('/active-product', verifyTokenAdmin, productController.ActiveProduct);
router.get('/get-detail-product-by-id', productController.getDetailProductById);
router.get('/get-all-product-detail-by-id', productController.getAllProductDetailById);
router.get('/get-all-product-detail-image-by-id', productController.getAllProductDetailImageById);
router.post('/create-new-product-detail', verifyTokenAdmin, productController.createNewProductDetail);
router.put('/update-product-detail', verifyTokenAdmin, productController.updateProductDetail);
router.get('/get-product-detail-by-id', productController.getDetailProductDetailById);
router.post('/create-product-detail-image', verifyTokenAdmin, productController.createNewProductDetailImage);
router.get('/get-product-detail-image-by-id', productController.getDetailProductImageById);
router.put('/update-product-detail-image', verifyTokenAdmin, productController.updateProductDetailImage);
router.delete('/delete-product-detail-image', verifyTokenAdmin, productController.deleteProductDetailImage);
router.delete('/delete-product-detail', verifyTokenAdmin, productController.deleteProductDetail);
router.get('/get-all-product-detail-size-by-id', productController.getAllProductDetailSizeById);
router.post('/create-product-detail-size', verifyTokenAdmin, productController.createNewProductDetailSize);
router.get('/get-detail-product-detail-size-by-id', productController.getDetailProductDetailSizeById);
router.put('/update-product-detail-size', verifyTokenAdmin, productController.updateProductDetailSize);
router.delete('/delete-product-detail-size', verifyTokenAdmin, productController.deleteProductDetailSize);
router.get('/get-product-feature', productController.getProductFeature);
router.get('/get-product-new', productController.getProductNew);
router.get('/get-product-shopcart', verifyTokenUser, productController.getProductShopCart);
router.get('/get-product-recommend', optionalAuth, productController.getProductRecommend);

// ==================== BANNER ====================
router.post('/create-new-banner', verifyTokenAdmin, bannerController.createNewBanner);
router.get('/get-detail-banner', bannerController.getDetailBanner);
router.get('/get-all-banner', bannerController.getAllBanner);
router.put('/update-banner', verifyTokenAdmin, bannerController.updateBanner);
router.delete('/delete-banner', verifyTokenAdmin, bannerController.deleteBanner);

// ==================== BLOG ====================
router.post('/create-new-blog', verifyTokenAdmin, blogController.createNewBlog);
router.get('/get-detail-blog', blogController.getDetailBlogById);
router.get('/get-all-blog', blogController.getAllBlog);
router.put('/update-blog', verifyTokenAdmin, blogController.updateBlog);
router.delete('/delete-blog', verifyTokenAdmin, blogController.deleteBlog);
router.get('/get-feature-blog', blogController.getFeatureBlog);
router.get('/get-new-blog', blogController.getNewBlog);

// ==================== TYPESHIP ====================
router.post('/create-new-typeship', verifyTokenAdmin, typeshipController.createNewTypeShip);
router.get('/get-detail-typeship', typeshipController.getDetailTypeshipById);
router.get('/get-all-typeship', typeshipController.getAllTypeship);
router.put('/update-typeship', verifyTokenAdmin, typeshipController.updateTypeship);
router.delete('/delete-typeship', verifyTokenAdmin, typeshipController.deleteTypeship);

// ==================== TYPEVOUCHER & VOUCHER ====================
router.post('/create-new-typevoucher', verifyTokenAdmin, voucherController.createNewTypeVoucher);
router.get('/get-detail-typevoucher', voucherController.getDetailTypeVoucherById);
router.get('/get-all-typevoucher', voucherController.getAllTypeVoucher);
router.put('/update-typevoucher', verifyTokenAdmin, voucherController.updateTypeVoucher);
router.delete('/delete-typevoucher', verifyTokenAdmin, voucherController.deleteTypeVoucher);
router.get('/get-select-typevoucher', voucherController.getSelectTypeVoucher);

router.post('/create-new-voucher', verifyTokenAdmin, voucherController.createNewVoucher);
router.get('/get-detail-voucher', voucherController.getDetailVoucherById);
router.get('/get-all-voucher', voucherController.getAllVoucher);
router.put('/update-voucher', verifyTokenAdmin, voucherController.updateVoucher);
router.delete('/delete-voucher', verifyTokenAdmin, voucherController.deleteVoucher);
router.post('/save-user-voucher', verifyTokenUser, voucherController.saveUserVoucher);
router.get('/get-all-voucher-by-userid', verifyTokenUser, voucherController.getAllVoucherByUserId);

// ==================== REVIEW & COMMENT ====================
router.post('/create-new-review', verifyTokenUser, commentController.createNewReview);
router.post('/reply-review', verifyTokenAdmin, commentController.ReplyReview);
router.get('/get-all-review-by-productId', commentController.getAllReviewByProductId);
router.delete('/delete-review', verifyTokenUser, commentController.deleteReview);

router.post('/create-new-comment', verifyTokenUser, commentController.createNewComment);
router.post('/reply-comment', verifyTokenAdmin, commentController.ReplyComment);
router.get('/get-all-comment-by-blogId', commentController.getAllCommentByBlogId);
router.delete('/delete-comment', verifyTokenUser, commentController.deleteComment);

// ==================== SHOPCART ====================
router.post('/add-shopcart', verifyTokenUser, shopCartController.addShopCart);
router.get('/get-all-shopcart-by-userId', verifyTokenUser, shopCartController.getAllShopCartByUserId);
router.delete('/delete-item-shopcart', verifyTokenUser, shopCartController.deleteItemShopCart);

// ==================== ORDERS & PAYMENTS ====================
router.post('/create-new-order', verifyTokenUser, orderController.createNewOrder);
router.get('/get-all-order', verifyTokenAdmin, orderController.getAllOrders);
router.get('/get-detail-order', verifyTokenUser, orderController.getDetailOrderById);
router.put('/update-status-order', verifyTokenUser, orderController.updateStatusOrder);
router.get('/get-all-order-by-user', verifyTokenUser, orderController.getAllOrdersByUser);
router.post('/payment-order', verifyTokenUser, orderController.paymentOrder);
router.post('/payment-order-success', verifyTokenUser, orderController.paymentOrderSuccess);
router.post('/payment-order-vnpay', verifyTokenUser, orderController.paymentOrderVnpay);
router.get('/vnpay_ipn', orderController.handleVnpayIpn);
router.post('/vnpay_return', verifyTokenUser, orderController.confirmOrderVnpay);
router.post('/payment-order-vnpay-success', verifyTokenUser, orderController.paymentOrderVnpaySuccess);
router.put('/confirm-order', verifyTokenShipper, orderController.confirmOrder);
router.get('/get-all-order-by-shipper', verifyTokenShipper, orderController.getAllOrdersByShipper);
router.put('/update-image-order', verifyTokenShipper, orderController.updateImageOrder);

// ==================== ADDRESS USER ====================
router.post('/create-new-address-user', verifyTokenUser, addressUserController.createNewAddressUser);
router.get('/get-all-address-user', verifyTokenUser, addressUserController.getAllAddressUserByUserId);
router.delete('/delete-address-user', verifyTokenUser, addressUserController.deleteAddressUser);
router.put('/edit-address-user', verifyTokenUser, addressUserController.editAddressUser);
router.get('/get-detail-address-user-by-id', verifyTokenUser, addressUserController.getDetailAddressUserById);

// ==================== MESSAGE ====================
router.post('/create-new-room', verifyTokenUser, messageController.createNewRoom);
router.post('/sendMessage', verifyTokenUser, messageController.sendMessage);
router.get('/loadMessage', verifyTokenUser, messageController.loadMessage);
router.get('/listRoomOfUser', verifyTokenUser, messageController.listRoomOfUser);
router.get('/listRoomOfAdmin', verifyTokenAdmin, messageController.listRoomOfAdmin);

// ==================== STATISTIC ====================
router.get('/get-count-card-statistic', verifyTokenAdmin, statisticController.getCountCardStatistic);
router.get('/get-count-status-order', verifyTokenAdmin, statisticController.getCountStatusOrder);
router.get('/get-statistic-by-month', verifyTokenAdmin, statisticController.getStatisticByMonth);
router.get('/get-statistic-by-day', verifyTokenAdmin, statisticController.getStatisticByDay);
router.get('/get-statistic-overturn', verifyTokenAdmin, statisticController.getStatisticOverturn);
router.get('/get-statistic-profit', verifyTokenAdmin, statisticController.getStatisticProfit);
router.get('/get-statistic-stock-product', verifyTokenAdmin, statisticController.getStatisticStockProduct);

// ==================== SUPPLIER ====================
router.post('/create-new-supplier', verifyTokenAdmin, supplierController.createNewSupplier);
router.get('/get-detail-supplier', verifyTokenAdmin, supplierController.getDetailSupplierById);
router.get('/get-all-supplier', verifyTokenAdmin, supplierController.getAllSupplier);
router.put('/update-supplier', verifyTokenAdmin, supplierController.updateSupplier);
router.delete('/delete-supplier', verifyTokenAdmin, supplierController.deleteSupplier);

// ==================== RECEIPT ====================
router.post('/create-new-receipt', verifyTokenAdmin, receiptController.createNewReceipt);
router.get('/get-detail-receipt', verifyTokenAdmin, receiptController.getDetailReceiptById);
router.get('/get-all-receipt', verifyTokenAdmin, receiptController.getAllReceipt);
router.put('/update-receipt', verifyTokenAdmin, receiptController.updateReceipt);
router.delete('/delete-receipt', verifyTokenAdmin, receiptController.deleteReceipt);
router.post('/create-new-detail-receipt', verifyTokenAdmin, receiptController.createNewReceiptDetail);

// ==================== BLOCKCHAIN LOG ====================
router.get('/get-all-blockchainlog', verifyTokenAdmin, blockchainLogController.getAllBlockchainLog);
router.get('/get-all-blockchainlogLC', verifyTokenAdmin, blockchainLogController.getAllBlockchainLogLC);
router.get('/blockchain/overview', verifyTokenAdmin, blockchainLogController.overview);
router.get('/blockchain/orders/:id/timeline', verifyTokenAdmin, blockchainLogController.timeline);
router.post('/blockchain/sync', verifyTokenAdmin, blockchainLogController.triggerSync);
router.get('/blockchain/verify/:id', verifyTokenAdmin, blockchainLogController.verifyLogById);

module.exports = router;
