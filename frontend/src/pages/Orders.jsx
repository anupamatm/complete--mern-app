import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

export default function Orders() {
  const { loading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState(null);

  const fetchOrders = async () => {
    try {
      const res = await api.get('/api/orders');
      setOrders(res.data || []);
    } catch (err) {
      if (err?.response?.status === 401) return;
      setError(err?.response?.data?.message || err.message);
    }
  };

  useEffect(() => {
    if (loading) return;
    fetchOrders();
  }, [loading]);

  if (loading) return <div className="container">Loading...</div>;
  if (error) return <div className="container text-danger">{error}</div>;

  return (
    <div className="container">
      <h2>Your Orders</h2>
      {orders.length === 0 ? (
        <div className="alert alert-info">No orders yet. Browse <Link to="/products">products</Link>.</div>
      ) : (
        <div className="list-group">
          {orders.map(o => (
            <div key={o._id} className="list-group-item">
              <div className="d-flex justify-content-between">
                <div>
                  <strong>Order #{o._id}</strong>
                  <div className="small text-muted">{new Date(o.createdAt).toLocaleString()}</div>
                </div>
                <div className="text-end">
                  <div>Total items: {o.totalItems}</div>
                  <div className="fw-bold">${(o.totalPrice || 0).toFixed(2)}</div>
                </div>
              </div>
              <div className="mt-2">
                <ul>
                  {(o.items || []).map((it, i) => <li key={i}>{it.qty} × {it.name} — ${it.price}</li>)}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
