import React, { useEffect, useState } from 'react';

export default function ProductForm({ initial = {}, onSubmit, onCancel, submitLabel = 'Save' }) {
  const [form, setForm] = useState({ name: '', description: '', price: '', category: '', image: null });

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
        <input className="form-control" name="category" value={form.category} onChange={handleChange} />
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
