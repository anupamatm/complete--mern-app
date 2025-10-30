import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import Modal from '../components/Modal';

export default function Cart() {
  const { loading } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPrice, setTotalPrice] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutMode, setCheckoutMode] = useState('form'); // 'form' | 'summary'
  const [address, setAddress] = useState({ fullName: '', line1: '', line2: '', city: '', postal: '', phone: '' });
  const [orderSummary, setOrderSummary] = useState(null);

  const fetchCart = async () => {
    try {
      const res = await api.get('/api/cart');
      const its = res.data.items || [];
      setItems(its);
      setTotalItems(res.data.totalItems || 0);
      const tp = its.reduce((s, it) => s + ((it.product?.price || 0) * (it.qty || 0)), 0);
      setTotalPrice(tp);
    } catch (err) {
      if (err?.response?.status === 401) return;
      setError(err?.response?.data?.message || err.message);
    }
  };

  useEffect(() => {
    if (loading) return;
    fetchCart();
  }, [loading]);

  const updateQty = async (productId, qty) => {
    setBusy(true);
    try {
      const res = await api.post('/api/cart', { product: productId, qty });
      const its = res.data.items || [];
      setItems(its);
      setTotalItems(res.data.totalItems || 0);
      const tp = its.reduce((s, it) => s + ((it.product?.price || 0) * (it.qty || 0)), 0);
      setTotalPrice(tp);
      // notify navbar and other listeners
      window.dispatchEvent(new Event('cartUpdated'));
    } catch (err) {
      alert(err?.response?.data?.message || err.message);
    } finally { setBusy(false); }
  };

  const removeItem = async (productId) => {
    if (!confirm('Remove item?')) return;
    setBusy(true);
    try {
      const res = await api.delete(`/api/cart/${productId}`);
      const its = res.data.items || [];
      setItems(its);
      setTotalItems(res.data.totalItems || 0);
      const tp = its.reduce((s, it) => s + ((it.product?.price || 0) * (it.qty || 0)), 0);
      setTotalPrice(tp);
      window.dispatchEvent(new Event('cartUpdated'));
    } catch (err) {
      alert(err?.response?.data?.message || err.message);
    } finally { setBusy(false); }
  };

  const clearCart = async () => {
    if (!confirm('Clear cart?')) return;
    try {
      await api.delete('/api/cart');
      setItems([]);
      setTotalItems(0);
      setTotalPrice(0);
      window.dispatchEvent(new Event('cartUpdated'));
    } catch (err) {
      alert(err?.response?.data?.message || err.message);
    }
  };

  const startCheckout = () => {
    setAddress({ fullName: '', line1: '', line2: '', city: '', postal: '', phone: '' });
    setCheckoutMode('form');
    setOrderSummary(null);
    setShowCheckout(true);
  };

  // After filling address, show a review page (payment is mocked). Actual order is created on Pay.
  const submitCheckout = (e) => {
    e.preventDefault();
    if (!address.fullName || !address.line1 || !address.city || !address.postal) {
      alert('Please fill name, address line 1, city and postal code');
      return;
    }
    const localSummary = {
      id: null,
      items: items.map(it => ({ name: it.product.name, qty: it.qty, price: it.product.price })),
      totalItems,
      totalPrice,
      address
    };
    setOrderSummary(localSummary);
    setCheckoutMode('review');
  };

  // Mock payment step, then create order on server and send invoice
  const processPayment = async () => {
    try {
      // simulate a small delay for payment
      await new Promise(r => setTimeout(r, 700));
      const res = await api.post('/api/orders', { address });
      const order = res.data;
      setOrderSummary({
        id: order._1 || order._id || order.id,
        items: order.items.map(it => ({ name: it.name, qty: it.qty, price: it.price })),
        totalItems: order.totalItems,
        totalPrice: order.totalPrice,
        address: order.address
      });
      // clear local cart state
      setItems([]);
      setTotalItems(0);
      setTotalPrice(0);
      window.dispatchEvent(new Event('cartUpdated'));
      setCheckoutMode('summary');
      // show confirmation and navigate to My Orders
      alert(`Payment successful — order #${order._id || order.id}`);
      setShowCheckout(false);
      // navigate user to orders page
      navigate('/orders');
    } catch (err) {
      alert(err?.response?.data?.message || err.message);
    }
  };

  if (loading) return <div className="container">Loading...</div>;
  if (error) return <div className="container text-danger">{error}</div>;

  return (
    <div className="container">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>Your Cart ({totalItems})</h2>
        <div>
          <Link className="btn btn-secondary me-2" to="/products">Continue shopping</Link>
          <button className="btn btn-primary me-2" onClick={startCheckout} disabled={items.length === 0}>Checkout</button>
          <button className="btn btn-danger" onClick={clearCart} disabled={items.length === 0}>Clear</button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="alert alert-info">Your cart is empty. Browse <Link to="/products">products</Link>.</div>
      ) : (
        <div className="list-group">
          {items.map(it => (
            <div key={it.product._id} className="list-group-item d-flex align-items-center">
              <div style={{ width: 120 }}>
                {it.product.imageUrl && <img src={(it.product.imageUrl.startsWith('http') ? it.product.imageUrl : `${import.meta.env.VITE_API_URL}${it.product.imageUrl}`)} alt="" style={{ width: '100%', height: 80, objectFit: 'cover' }} />}
              </div>
              <div className="flex-grow-1 ms-3">
                <Link to={`/products/${it.product._id}`} className="h6 d-block mb-1">{it.product.name}</Link>
                <div className="mb-1">Price: ${it.product.price}</div>
                <div className="d-flex align-items-center gap-2">
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => updateQty(it.product._id, it.qty - 1)} disabled={busy}>-</button>
                  <input className="form-control form-control-sm text-center" style={{ width: 60 }} value={it.qty} onChange={e => updateQty(it.product._id, Number(e.target.value) || 0)} />
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => updateQty(it.product._id, it.qty + 1)} disabled={busy}>+</button>
                  <button className="btn btn-sm btn-outline-danger ms-3" onClick={() => removeItem(it.product._id)} disabled={busy}>Remove</button>
                </div>
              </div>
            </div>
          ))}
          <div className="list-group-item d-flex justify-content-end align-items-center">
            <div>
              {showCheckout && (
                <Modal title={checkoutMode === 'form' ? 'Checkout' : 'Order confirmation'} onClose={() => { setShowCheckout(false); setOrderSummary(null); }}>
                  {checkoutMode === 'form' ? (
                    <form onSubmit={submitCheckout}>
                      <div className="mb-2">
                        <label className="form-label">Full name</label>
                        <input className="form-control" value={address.fullName} onChange={e => setAddress(a => ({ ...a, fullName: e.target.value }))} required />
                      </div>
                      <div className="mb-2">
                        <label className="form-label">Address line 1</label>
                        <input className="form-control" value={address.line1} onChange={e => setAddress(a => ({ ...a, line1: e.target.value }))} required />
                      </div>
                      <div className="mb-2">
                        <label className="form-label">Address line 2</label>
                        <input className="form-control" value={address.line2} onChange={e => setAddress(a => ({ ...a, line2: e.target.value }))} />
                      </div>
                      <div className="row">
                        <div className="col-md-6 mb-2">
                          <label className="form-label">City</label>
                          <input className="form-control" value={address.city} onChange={e => setAddress(a => ({ ...a, city: e.target.value }))} required />
                        </div>
                        <div className="col-md-6 mb-2">
                          <label className="form-label">Postal code</label>
                          <input className="form-control" value={address.postal} onChange={e => setAddress(a => ({ ...a, postal: e.target.value }))} required />
                        </div>
                      </div>
                      <div className="mb-2">
                        <label className="form-label">Phone</label>
                        <input className="form-control" value={address.phone} onChange={e => setAddress(a => ({ ...a, phone: e.target.value }))} />
                      </div>
                      <div className="d-flex gap-2">
                  <button className="btn btn-primary" type="submit">Review</button>
                        <button type="button" className="btn btn-secondary" onClick={() => { setShowCheckout(false); setOrderSummary(null); }}>Cancel</button>
                      </div>
                    </form>
                  ) : checkoutMode === 'review' ? (
                    <div>
                      <h5>Review your order</h5>
                      <div className="mb-2">Items:</div>
                      <ul>
                        {orderSummary.items.map((it, idx) => <li key={idx}>{it.qty} × {it.name} — ${it.price}</li>)}
                      </ul>
                      <div className="fw-bold">Total: ${orderSummary.totalPrice.toFixed(2)}</div>
                      <div className="mt-3">
                        <h6>Ship to</h6>
                        <div>{orderSummary.address.fullName}</div>
                        <div>{orderSummary.address.line1}</div>
                        {orderSummary.address.line2 && <div>{orderSummary.address.line2}</div>}
                        <div>{orderSummary.address.city} — {orderSummary.address.postal}</div>
                        {orderSummary.address.phone && <div>Phone: {orderSummary.address.phone}</div>}
                      </div>
                      <div className="d-flex gap-2 mt-3">
                        <button className="btn btn-success" onClick={processPayment}>Pay (mock)</button>
                        <button className="btn btn-secondary" onClick={() => setCheckoutMode('form')}>Back</button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <h5>Order #{orderSummary.id}</h5>
                      <div className="mb-2">Items:</div>
                      <ul>
                        {orderSummary.items.map((it, idx) => <li key={idx}>{it.qty} × {it.name} — ${it.price}</li>)}
                      </ul>
                      <div className="fw-bold">Total: ${orderSummary.totalPrice.toFixed(2)}</div>
                      <div className="mt-3">
                        <h6>Ship to</h6>
                        <div>{orderSummary.address.fullName}</div>
                        <div>{orderSummary.address.line1}</div>
                        {orderSummary.address.line2 && <div>{orderSummary.address.line2}</div>}
                        <div>{orderSummary.address.city} — {orderSummary.address.postal}</div>
                        {orderSummary.address.phone && <div>Phone: {orderSummary.address.phone}</div>}
                      </div>
                      <div className="d-flex gap-2 mt-3">
                        <button className="btn btn-primary" onClick={() => { setShowCheckout(false); setOrderSummary(null); }}>Done</button>
                        <Link className="btn btn-secondary" to="/products" onClick={() => { setShowCheckout(false); setOrderSummary(null); }}>Continue shopping</Link>
                      </div>
                    </div>
                  )}
                </Modal>
              )}
              <div className="fw-bold">Total: ${totalPrice.toFixed(2)}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
