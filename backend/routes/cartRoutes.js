const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const cartController = require('../controllers/cartController');

// All cart routes require authentication
router.get('/', auth, cartController.getCart);
router.post('/', auth, cartController.addOrUpdateItem); // body: { product, qty }
router.delete('/:productId', auth, cartController.removeItem);
router.delete('/', auth, cartController.clearCart); // clear

module.exports = router;
