import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ProductForm({ initial = {}, onSubmit, onCancel, submitLabel = 'Save' }) {
  const [form, setForm] = useState({ name: '', description: '', price: '', category: '', image: null });
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    if (initial) {
      setForm({
        name: initial.name || '',
        description: initial.description || '',
        price: initial.price != null ? initial.price : '',
        category: initial.category?.name || '',
        image: null,
      });
    }
  }, [initial]);

  const { loading } = useAuth();

  useEffect(() => {
    let mounted = true;
    async function loadCats() {
      try {
        const res = await api.get('/api/categories');
        if (!mounted) return;
        setCategories(res.data.items || []);
      } catch (err) {
        // ignore unauthorized while auth is restoring
        if (err?.response?.status === 401) return;
        // otherwise ignore but log for debugging
        console.warn('Failed to load categories', err?.response || err);
      }
    }
    if (!loading) loadCats();
    return () => { mounted = false; };
  }, [loading]);

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleFile = e => {
    const file = e.target.files[0];
    setForm(prev => ({ ...prev, image: file }));
  };

  const handleSubmit = e => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('name', form.name);
    fd.append('description', form.description);
    fd.append('price', form.price);
    fd.append('category', form.category);
    if (form.image) fd.append('image', form.image);
    onSubmit(fd);
  };

  return (
    <form onSubmit={handleSubmit} className="card p-3">
      <div className="mb-2">
        <label className="form-label">Name</label>
        <input className="form-control" name="name" value={form.name} onChange={handleChange} required />
      </div>
      <div className="mb-2">
        <label className="form-label">Description</label>
        <textarea className="form-control" name="description" value={form.description} onChange={handleChange} />
      </div>
      <div className="mb-2">
        <label className="form-label">Price</label>
        <input className="form-control" name="price" value={form.price} onChange={handleChange} type="number" step="0.01" />
      </div>
      <div className="mb-2">
        <label className="form-label">Category</label>
        <select className="form-select mb-2" name="category" value={form.category} onChange={handleChange}>
          <option value="">-- choose category --</option>
          {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
        </select>
        <input className="form-control" name="category" value={form.category} onChange={handleChange} placeholder="Or type a new category" />
      </div>
      <div className="mb-2">
        <label className="form-label">Image</label>
        <input className="form-control" type="file" accept="image/*" onChange={handleFile} />
      </div>
      <div className="d-flex gap-2">
        <button className="btn btn-primary" type="submit">{submitLabel}</button>
        {onCancel && <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
