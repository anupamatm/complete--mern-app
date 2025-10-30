import React, { useEffect, useState } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

function CategoryForm({ initial = {}, onSubmit, onCancel }) {
  const [name, setName] = useState(initial?.name || '');
  useEffect(() => setName(initial?.name || ''), [initial]);
  return (
    <form onSubmit={e => { e.preventDefault(); onSubmit({ name }); }}>
      <div className="mb-2">
        <label className="form-label">Name</label>
        <input className="form-control" value={name} onChange={e => setName(e.target.value)} required />
      </div>
      <div className="d-flex gap-2">
        <button className="btn btn-primary" type="submit">Save</button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function Categories() {
  const [items, setItems] = useState([]);
  const { user, loading } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);

  const fetch = async () => {
    try {
      const res = await api.get('/api/categories');
      setItems(res.data.items || []);
    } catch (err) {
      // if unauthorized, don't spam alert on mount
      if (err?.response?.status === 401) return;
      alert(err?.response?.data?.message || err.message);
    }
  };

  useEffect(() => {
    if (loading) return; // wait until auth restore finishes
    fetch();
  }, [loading]);

  const handleAdd = async (payload) => {
    try {
      await api.post('/api/categories', payload);
      setShowModal(false);
      fetch();
    } catch (err) { alert(err?.response?.data?.message || err.message); }
  };

  const handleEdit = async (payload) => {
    try {
      await api.put(`/api/categories/${editing._id}`, payload);
      setShowModal(false);
      setEditing(null);
      fetch();
    } catch (err) { alert(err?.response?.data?.message || err.message); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete category?')) return;
    try {
      await api.delete(`/api/categories/${id}`);
      fetch();
    } catch (err) { alert(err?.response?.data?.message || err.message); }
  };

  return (
    <div className="container">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>Categories</h2>
        <div>
          {isAdmin && <button className="btn btn-primary" onClick={() => { setEditing(null); setShowModal(true); }}>Add</button>}
        </div>
      </div>

      <div className="list-group">
        {items.map(c => (
          <div key={c._id} className="list-group-item d-flex justify-content-between align-items-center">
            <div>{c.name}</div>
            <div className="d-flex gap-2">
              {isAdmin && <>
                <button className="btn btn-sm btn-outline-primary" onClick={() => { setEditing(c); setShowModal(true); }}>Edit</button>
                <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(c._id)}>Delete</button>
              </>}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <Modal title={editing ? 'Edit category' : 'Add category'} onClose={() => { setShowModal(false); setEditing(null); }}>
          <CategoryForm initial={editing} onSubmit={editing ? handleEdit : handleAdd} onCancel={() => { setShowModal(false); setEditing(null); }} />
        </Modal>
      )}
    </div>
  );
}
