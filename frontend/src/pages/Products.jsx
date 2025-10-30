import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import ProductForm from '../components/ProductForm';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

export default function Products() {
  const [items, setItems] = useState([]);
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const fetchProducts = useCallback(async () => {
    try {
      const res = await api.get('/api/products', { params: { q, category } });
      setItems(res.data.items || []);
    } catch (err) {
      alert(err?.response?.data?.message || err.message);
    }
  }, [q, category]);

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
        <input className="form-control" placeholder="Filter by category" value={category} onChange={e => setCategory(e.target.value)} />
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
              {p.imageUrl && <img src={(p.imageUrl.startsWith('http') ? p.imageUrl : `${import.meta.env.VITE_API_URL}${p.imageUrl}`)} alt="" className="card-img-top" style={{ height: 180, objectFit: 'cover' }} />}
              <div className="card-body">
                <h5 className="card-title">{p.name}</h5>
                <p className="card-text">{p.description}</p>
                <p className="mb-1"><strong>Price:</strong> ${p.price}</p>
                {p.category && <p className="mb-1"><strong>Category:</strong> {p.category.name}</p>}
                {isAdmin && (
                  <div className="d-flex gap-2 mt-2">
                    <button className="btn btn-sm btn-outline-primary" onClick={() => startEdit(p)}>Edit</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(p._id)}>Delete</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
