const Cart = require('../models/Cart');
const Product = require('../models/Product');
const mongoose = require('mongoose');

// Get current user's cart
exports.getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
    if (!cart) return res.json({ items: [], totalItems: 0 });
    const totalItems = cart.items.reduce((s, it) => s + it.qty, 0);
    res.json({ items: cart.items, totalItems });
  } catch (err) {
    console.error('getCart err', err);
    res.status(500).json({ message: err.message });
  }
};

// Add or update an item in the cart: { product: id, qty }
exports.addOrUpdateItem = async (req, res) => {
  try {
    const { product, qty } = req.body;
    if (!product) return res.status(400).json({ message: 'product is required' });
    const q = Number(qty) || 1;
    if (!mongoose.Types.ObjectId.isValid(product)) return res.status(400).json({ message: 'invalid product id' });
    const p = await Product.findById(product);
    if (!p) return res.status(404).json({ message: 'product not found' });

    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) {
      cart = new Cart({ user: req.user.id, items: [] });
    }
    const idx = cart.items.findIndex(it => it.product.toString() === product);
    if (idx >= 0) {
      // set qty
      cart.items[idx].qty = q;
      if (cart.items[idx].qty <= 0) {
        cart.items.splice(idx, 1);
      }
    } else if (q > 0) {
      cart.items.push({ product, qty: q });
    }

    await cart.save();
    await cart.populate('items.product');
    const totalItems = cart.items.reduce((s, it) => s + it.qty, 0);
    res.json({ items: cart.items, totalItems });
  } catch (err) {
    console.error('addOrUpdateItem err', err);
    res.status(500).json({ message: err.message });
  }
};

// Remove a product from cart
exports.removeItem = async (req, res) => {
  try {
    const productId = req.params.productId;
    if (!mongoose.Types.ObjectId.isValid(productId)) return res.status(400).json({ message: 'invalid product id' });
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return res.status(404).json({ message: 'cart not found' });
    cart.items = cart.items.filter(it => it.product.toString() !== productId);
    await cart.save();
    await cart.populate('items.product');
    const totalItems = cart.items.reduce((s, it) => s + it.qty, 0);
    res.json({ items: cart.items, totalItems });
  } catch (err) {
    console.error('removeItem err', err);
    res.status(500).json({ message: err.message });
  }
};

// Clear cart
exports.clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });
    if (cart) {
      cart.items = [];
      await cart.save();
    }
    res.json({ message: 'cleared' });
  } catch (err) {
    console.error('clearCart err', err);
    res.status(500).json({ message: err.message });
  }
};
