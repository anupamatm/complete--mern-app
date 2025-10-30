import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

export default function Cart() {
  const { loading } = useAuth();
  const [items, setItems] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPrice, setTotalPrice] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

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

  if (loading) return <div className="container">Loading...</div>;
  if (error) return <div className="container text-danger">{error}</div>;

  return (
    <div className="container">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>Your Cart ({totalItems})</h2>
        <div>
          <Link className="btn btn-secondary me-2" to="/products">Continue shopping</Link>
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
              <div className="fw-bold">Total: ${totalPrice.toFixed(2)}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
