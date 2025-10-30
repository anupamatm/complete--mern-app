import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [product, setProduct] = useState(null);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (loading) return; // wait for auth restore
      setLoadingProduct(true);
      try {
        const res = await api.get(`/api/products/${id}`);
        if (!mounted) return;
        setProduct(res.data);
      } catch (err) {
        if (!mounted) return;
        setError(err?.response?.data?.message || err.message);
      } finally {
        if (mounted) setLoadingProduct(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [id, loading]);

  const handleDelete = async () => {
    if (!confirm('Delete this product?')) return;
    try {
      await api.delete(`/api/products/${id}`);
      navigate('/products');
    } catch (err) {
      alert(err?.response?.data?.message || err.message);
    }
  };

  if (loadingProduct) return <div className="container">Loading...</div>;
  if (error) return <div className="container text-danger">{error}</div>;
  if (!product) return <div className="container">Not found</div>;

  return (
    <div className="container">
      <div className="card">
        {product.imageUrl && <img src={(product.imageUrl.startsWith('http') ? product.imageUrl : `${import.meta.env.VITE_API_URL}${product.imageUrl}`)} alt="" className="card-img-top" style={{ maxHeight: 400, objectFit: 'cover' }} />}
        <div className="card-body">
          <h3 className="card-title">{product.name}</h3>
          <p className="card-text">{product.description}</p>
          <p className="mb-1"><strong>Price:</strong> ${product.price}</p>
          {product.category && <p className="mb-1"><strong>Category:</strong> {product.category.name}</p>}
          <div className="d-flex gap-2 mt-3">
            <button className="btn btn-secondary" onClick={() => navigate('/products')}>Back</button>
            {isAdmin && <button className="btn btn-danger" onClick={handleDelete}>Delete</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
