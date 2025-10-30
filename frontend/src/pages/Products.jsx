import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import { Link } from 'react-router-dom';
import ProductForm from '../components/ProductForm';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

export default function Products() {
  const [items, setItems] = useState([]);
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const { loading } = useAuth();

  const fetchProducts = useCallback(async () => {
    if (loading) return; // don't call while auth is being restored
    try {
      const res = await api.get('/api/products', { params: { q, category } });
      setItems(res.data.items || []);
    } catch (err) {
      // if unauthorized during initial mount, don't spam alerts
      if (err?.response?.status === 401) return;
      alert(err?.response?.data?.message || err.message);
    }
  }, [q, category, loading]);

  useEffect(() => {
    let mounted = true;
    async function loadCats() {
      try {
        const res = await api.get('/api/categories');
        if (!mounted) return;
        setCategories(res.data.items || []);
      } catch (err) {
        if (err?.response?.status === 401) return;
        console.warn('Failed to load categories for filter', err?.response || err);
      }
    }
    if (!loading) loadCats();
    return () => { mounted = false; };
  }, [loading]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleAdd = async (formData) => {
    try {
  await api.post('/api/products', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  setShowForm(false);
  fetchProducts();
    } catch (err) {
      alert(err?.response?.data?.message || err.message);
    }
  };

  const handleEdit = async (formData) => {
    try {
  await api.put(`/api/products/${editing._id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  setEditing(null);
  setShowForm(false);
  fetchProducts();
    } catch (err) {
      alert(err?.response?.data?.message || err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return;
    try {
  await api.delete(`/api/products/${id}`);
  fetchProducts();
    } catch (err) {
      alert(err?.response?.data?.message || err.message);
    }
  };

  const startEdit = (p) => { setEditing(p); setShowForm(true); };

  const addToCart = async (productId) => {
    try {
      await api.post('/api/cart', { product: productId, qty: 1 });
      // notify other parts of app (navbar) that cart changed
      window.dispatchEvent(new Event('cartUpdated'));
      alert('Added to cart');
    } catch (err) {
      if (err?.response?.status === 401) {
        alert('Please login to add to cart');
        return;
      }
      alert(err?.response?.data?.message || err.message);
    }
  };

  return (
    <div className="container">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>Products</h2>
        <div>
          {isAdmin && <button className="btn btn-primary me-2" onClick={() => { setEditing(null); setShowForm(true); }}>Add</button>}
        </div>
      </div>

      <div className="mb-3 d-flex gap-2">
        <input className="form-control" placeholder="Search by name" value={q} onChange={e => setQ(e.target.value)} />
        <select className="form-select" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">-- all categories --</option>
          {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
        </select>
      </div>

      {showForm && (
        <Modal title={editing ? 'Edit product' : 'Add product'} onClose={() => { setShowForm(false); setEditing(null); }}>
          <ProductForm initial={editing} onSubmit={editing ? handleEdit : handleAdd} onCancel={() => { setShowForm(false); setEditing(null); }} submitLabel={editing ? 'Update' : 'Create'} />
        </Modal>
      )}

      <div className="row">
        {items.map(p => (
          <div className="col-md-4" key={p._id}>
            <div className="card mb-3">
              {p.imageUrl && (
                <Link to={`/products/${p._id}`}>
                  <img src={(p.imageUrl.startsWith('http') ? p.imageUrl : `${import.meta.env.VITE_API_URL}${p.imageUrl}`)} alt="" className="card-img-top" style={{ height: 180, objectFit: 'cover' }} />
                </Link>
              )}
              <div className="card-body">
                <h5 className="card-title"><Link to={`/products/${p._id}`} className="stretched-link text-decoration-none">{p.name}</Link></h5>
                <p className="card-text">{p.description}</p>
                <p className="mb-1"><strong>Price:</strong> ${p.price}</p>
                {p.category && <p className="mb-1"><strong>Category:</strong> {p.category.name}</p>}
                <div className="d-flex gap-2 mt-2">
                  {!isAdmin && <button className="btn btn-sm btn-outline-primary" onClick={() => addToCart(p._id)}>Add to cart</button>}
                  {isAdmin && (
                    <>
                      <button className="btn btn-sm btn-outline-primary" onClick={() => startEdit(p)}>Edit</button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(p._id)}>Delete</button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
