const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const paymentController = require('../controllers/paymentController');

// create a Stripe Checkout session
router.post('/create-checkout-session', auth, paymentController.createCheckoutSession);
// confirm session after redirect and create order from cart
router.post('/confirm', auth, paymentController.confirmSessionAndCreateOrder);

// Note: webhook endpoint is mounted directly in server.js with raw body parsing to validate signature.

module.exports = router;
