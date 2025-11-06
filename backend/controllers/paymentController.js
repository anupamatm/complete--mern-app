const Stripe = require('stripe');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const User = require('../models/User');

let stripe;

function initStripe() {
  if (!stripe && process.env.STRIPE_SECRET_KEY) stripe = Stripe(process.env.STRIPE_SECRET_KEY);
}

// Create a Stripe Checkout session from the user's cart
exports.createCheckoutSession = async (req, res) => {
  if (!process.env.STRIPE_SECRET_KEY) {
    return res.status(500).json({ message: 'Stripe secret is not configured (STRIPE_SECRET_KEY). Set your Stripe secret key in the environment (.env) before creating a session.' });
  }
  initStripe();
  try {
    const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
    if (!cart || !cart.items.length) return res.status(400).json({ message: 'Cart is empty' });

    const line_items = cart.items.map(it => {
      const price = Math.round((it.product.price || 0) * 100); // cents
      return {
        price_data: {
          currency: 'usd',
          product_data: { name: it.product.name },
          unit_amount: price
        },
        quantity: it.qty
      };
    });

    const address = req.body?.address || null;

    // Normalize FRONTEND_URL
    let frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    try {
      if (!/^https?:\/\//i.test(frontendUrl)) frontendUrl = `http://${frontendUrl}`;
      new URL(frontendUrl);
    } catch (e) {
      console.error('Invalid FRONTEND_URL:', process.env.FRONTEND_URL, e);
      return res.status(500).json({ message: 'Invalid FRONTEND_URL configured on the server. It must include http:// or https://.' });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items,
      mode: 'payment',
      shipping_address_collection: { allowed_countries: ['US', 'IN'] },
      customer_email: req.user.email,
      metadata: address ? { address: JSON.stringify(address) } : {},
      success_url: `${frontendUrl.replace(/\/$/, '')}/orders?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl.replace(/\/$/, '')}/cart`
    });

    res.json({ url: session.url, id: session.id });
  } catch (err) {
    console.error('createCheckoutSession err', err);
    res.status(500).json({ message: err.message });
  }
};

// Confirm checkout session after Stripe redirects back and create an order from cart
exports.confirmSessionAndCreateOrder = async (req, res) => {
  if (!process.env.STRIPE_SECRET_KEY) {
    return res.status(500).json({ message: 'Stripe secret is not configured (STRIPE_SECRET_KEY). Set your Stripe secret key in the environment (.env) before confirming a session.' });
  }
  initStripe();
  try {
    const { sessionId } = req.body;
    if (!sessionId) return res.status(400).json({ message: 'sessionId is required' });

    const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['line_items'] });
    if (!session || session.payment_status !== 'paid') {
      return res.status(400).json({ message: 'Payment not completed' });
    }

    // Build address: prefer metadata (if we passed it), else shipping/customer details
    let address = { fullName: '', line1: '', line2: '', city: '', postal: '', phone: '' };
    try {
      if (session.metadata && session.metadata.address) {
        const metaAddr = JSON.parse(session.metadata.address);
        address = {
          fullName: metaAddr.fullName || metaAddr.name || '',
          line1: metaAddr.line1 || '',
          line2: metaAddr.line2 || '',
          city: metaAddr.city || '',
          postal: metaAddr.postal || metaAddr.postal_code || '',
          phone: metaAddr.phone || ''
        };
      } else {
        const shipping = session.shipping || null;
        const customer_details = session.customer_details || {};
        address = {
          fullName: shipping?.name || customer_details?.name || '',
          line1: shipping?.address?.line1 || '',
          line2: shipping?.address?.line2 || '',
          city: shipping?.address?.city || '',
          postal: shipping?.address?.postal_code || customer_details?.postal_code || '',
          phone: shipping?.phone || customer_details?.phone || ''
        };
      }
    } catch (e) {
      console.warn('Failed to parse session.metadata.address', e);
    }

    // Load cart and create order (similar to existing orderController.createOrder)
    const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
    if (!cart || !cart.items.length) return res.status(400).json({ message: 'Cart is empty' });

    const items = cart.items.map(it => ({ product: it.product._id, name: it.product.name, price: it.product.price, qty: it.qty }));
    const totalItems = items.reduce((s, it) => s + it.qty, 0);
    const totalPrice = items.reduce((s, it) => s + (it.price * it.qty), 0);

    // avoid duplicate orders: check by sessionId
    const existing = await Order.findOne({ 'payment.sessionId': session.id });
    if (existing) return res.status(200).json(existing);

    const order = new Order({ user: req.user.id, items, totalItems, totalPrice, address, payment: { provider: 'stripe', sessionId: session.id, intentId: session.payment_intent } });
    await order.save();

    // clear cart
    await Cart.findOneAndDelete({ user: req.user.id });

    await order.populate('items.product');

    res.status(201).json(order);
  } catch (err) {
    console.error('confirmSessionAndCreateOrder err', err);
    res.status(500).json({ message: err.message });
  }
};

// Stripe webhook to handle asynchronous events (recommended)
exports.webhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!process.env.STRIPE_SECRET_KEY) return res.status(500).send('Stripe secret (STRIPE_SECRET_KEY) not configured');
  if (!webhookSecret) return res.status(500).send('Stripe webhook secret (STRIPE_WEBHOOK_SECRET) not configured');
  initStripe();
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the checkout.session.completed event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    // only create order if payment succeeded
    if (session.payment_status === 'paid') {
      try {
        // protect against duplicates
        const existing = await Order.findOne({ 'payment.sessionId': session.id });
        if (existing) {
          return res.json({ received: true, note: 'order already exists' });
        }

        // find user by customer email
        const email = session.customer_email;
        const user = email ? await User.findOne({ email }) : null;
        let items = [];
        let totalItems = 0;
        let totalPrice = 0;

        if (user) {
          const cart = await Cart.findOne({ user: user._id }).populate('items.product');
          if (cart && cart.items.length) {
            items = cart.items.map(it => ({ product: it.product._id, name: it.product.name, price: it.product.price, qty: it.qty }));
            totalItems = items.reduce((s, it) => s + it.qty, 0);
            totalPrice = items.reduce((s, it) => s + (it.price * it.qty), 0);
            // clear cart
            await Cart.findOneAndDelete({ user: user._id });
          } else {
            // fall back to line_items from Stripe
            const sessionFull = await stripe.checkout.sessions.retrieve(session.id, { expand: ['line_items'] });
            const line_items = sessionFull.line_items?.data || [];
            items = line_items.map(li => ({ name: li.description || (li.price?.product?.name || 'item'), qty: li.quantity || 1, price: (li.price?.unit_amount || 0) / 100 }));
            totalItems = items.reduce((s, it) => s + it.qty, 0);
            totalPrice = items.reduce((s, it) => s + (it.price * it.qty), 0);
          }

          // address: prefer metadata
          let address = { fullName: '', line1: '', line2: '', city: '', postal: '', phone: '' };
          try {
            if (session.metadata && session.metadata.address) {
              const metaAddr = JSON.parse(session.metadata.address);
              address = {
                fullName: metaAddr.fullName || metaAddr.name || '',
                line1: metaAddr.line1 || '',
                line2: metaAddr.line2 || '',
                city: metaAddr.city || '',
                postal: metaAddr.postal || metaAddr.postal_code || '',
                phone: metaAddr.phone || ''
              };
            } else {
              const shipping = session.shipping || null;
              const customer_details = session.customer_details || {};
              address = {
                fullName: shipping?.name || customer_details?.name || '',
                line1: shipping?.address?.line1 || '',
                line2: shipping?.address?.line2 || '',
                city: shipping?.address?.city || '',
                postal: shipping?.address?.postal_code || customer_details?.postal_code || '',
                phone: shipping?.phone || customer_details?.phone || ''
              };
            }
          } catch (e) {
            console.warn('Failed to parse metadata address in webhook', e);
          }

          const order = new Order({ user: user._id, items, totalItems, totalPrice, address, payment: { provider: 'stripe', sessionId: session.id, intentId: session.payment_intent } });
          await order.save();
          return res.json({ received: true });
        } else {
          console.warn('Webhook: user not found for email', session.customer_email);
          return res.status(400).json({ received: false, message: 'user not found' });
        }
      } catch (e) {
        console.error('webhook handler error', e);
        return res.status(500).json({ received: false, message: e.message });
      }
    }
  }

  res.json({ received: true });
};
