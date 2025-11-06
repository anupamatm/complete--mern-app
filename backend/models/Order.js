const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: String,
  price: Number,
  qty: Number
}, { _id: false });

const addressSchema = new mongoose.Schema({
  fullName: String,
  line1: String,
  line2: String,
  city: String,
  postal: String,
  phone: String
}, { _id: false });

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [orderItemSchema],
  totalItems: Number,
  totalPrice: Number,
  address: addressSchema,
  status: { type: String, default: 'pending' },
  payment: {
    provider: String,
    sessionId: String,
    intentId: String
  }
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
