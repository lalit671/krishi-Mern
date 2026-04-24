const express = require('express');
const router = express.Router();
const marketplaceController = require('./marketplace.controller');
const auth = require('../../middleware/auth');

// Health check
router.get('/health', marketplaceController.health);

// Public routes
router.get('/listings', marketplaceController.getListings);
router.get('/orders', marketplaceController.getBuyerOrders);

// Protected routes - Farmer/Buyer
router.post('/listings', auth, marketplaceController.createListing);
router.post('/checkout', auth, marketplaceController.checkout);
router.get('/dashboard/:farmer_id', auth, marketplaceController.getSellerDashboard);

// Admin routes
router.get('/admin/orders', auth.authorizeRole('admin'), marketplaceController.getAllOrders);

// Merchant routes
router.get('/merchant/products', auth, marketplaceController.getMerchantProducts);
router.post('/merchant/products', auth, marketplaceController.createMerchantProduct);
router.put('/merchant/products/:productId', auth, marketplaceController.updateMerchantProduct);
router.delete('/merchant/products/:productId', auth, marketplaceController.deleteMerchantProduct);
router.get('/merchant/dashboard', auth, marketplaceController.getMerchantDashboard);
router.get('/merchant/orders', auth, marketplaceController.getMerchantOrders);
router.put('/merchant/orders/:orderId/advance', auth, marketplaceController.advanceOrderStatus);
router.post('/merchant/orders/:orderId/verify-delivery', auth, marketplaceController.verifyDelivery);

// Cart routes
router.get('/cart', auth, marketplaceController.getCart);
router.post('/cart', auth, marketplaceController.addToCart);
router.put('/cart/:listingId', auth, marketplaceController.updateCartItem);
router.delete('/cart/:listingId', auth, marketplaceController.removeFromCart);
router.delete('/cart', auth, marketplaceController.clearCart);

// Mandi price routes
router.get('/mandi/:cropType', marketplaceController.getMandiPrice);
router.post('/validate-price', marketplaceController.validatePrice);

module.exports = router;
