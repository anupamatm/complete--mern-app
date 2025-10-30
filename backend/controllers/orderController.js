const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const nodemailer = require('nodemailer');
require('dotenv').config();

// create transporter for sending invoices
const transporter = nodemailer.createTransport({
  service: 'gmail',
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

exports.createOrder = async (req, res) => {
  try {
    const { address } = req.body;
    if (!address) return res.status(400).json({ message: 'Address is required' });

    // load cart
    const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
    if (!cart || !cart.items.length) return res.status(400).json({ message: 'Cart is empty' });

    const items = cart.items.map(it => ({ product: it.product._id, name: it.product.name, price: it.product.price, qty: it.qty }));
    const totalItems = items.reduce((s, it) => s + it.qty, 0);
    const totalPrice = items.reduce((s, it) => s + (it.price * it.qty), 0);

    const order = new Order({ user: req.user.id, items, totalItems, totalPrice, address });
    await order.save();

    // clear cart
    await Cart.findOneAndDelete({ user: req.user.id });

    // send invoice email (simple text)
    try {
      const userEmail = req.user.email;
      if (userEmail) {
        const htmlLines = [`<h3>Order ${order._id} confirmation</h3>`, `<p>Total items: ${totalItems}</p>`, `<p>Total price: $${totalPrice.toFixed(2)}</p>`, '<h4>Items</h4>', '<ul>'];
        items.forEach(it => htmlLines.push(`<li>${it.qty} × ${it.name} — $${it.price}</li>`));
        htmlLines.push('</ul>');
        htmlLines.push('<h4>Shipping address</h4>');
        htmlLines.push(`<div>${address.fullName}</div>`);
        htmlLines.push(`<div>${address.line1}</div>`);
        if (address.line2) htmlLines.push(`<div>${address.line2}</div>`);
        htmlLines.push(`<div>${address.city} — ${address.postal}</div>`);
        if (address.phone) htmlLines.push(`<div>Phone: ${address.phone}</div>`);

        await transporter.sendMail({
          to: userEmail,
          subject: `Invoice for order ${order._id}`,
          html: htmlLines.join('')
        });
      }
    } catch (e) {
      console.warn('orderController: failed to send invoice', e);
    }

    // populate items.product for response
    await order.populate('items.product');

    res.status(201).json(order);
  } catch (err) {
    console.error('createOrder err', err);
    res.status(500).json({ message: err.message });
  }
};

exports.listOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    console.error('listOrders err', err);
    res.status(500).json({ message: err.message });
  }
};

exports.getOrder = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user.id });
    if (!order) return res.status(404).json({ message: 'Not found' });
    res.json(order);
  } catch (err) {
    console.error('getOrder err', err);
    res.status(500).json({ message: err.message });
  }
};
