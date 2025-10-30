import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

export default function Navbar() {
  const { user, logout, loading } = useAuth();
  const [cartCount, setCartCount] = useState(0);
  const navigate = useNavigate();
  useEffect(() => {
    let mounted = true;
    async function loadCart() {
      try {
        const res = await api.get('/api/cart');
        if (!mounted) return;
        setCartCount(res.data?.totalItems || 0);
      } catch (err) {
        // ignore 401 while loading
        if (err?.response?.status === 401) return;
        console.warn('Navbar: failed to load cart', err?.response || err);
      }
    }

  // initial load when user appears; reset if logged out
  if (!loading && user) loadCart();
  if (!user) setCartCount(0);

    // update on custom event
    const onCartUpdated = () => { loadCart(); };
    window.addEventListener('cartUpdated', onCartUpdated);
    return () => { mounted = false; window.removeEventListener('cartUpdated', onCartUpdated); };
  }, [loading, user]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-light">
      <div className="container-fluid">
        <Link className="navbar-brand" to="/">AuthApp</Link>
        <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarSupportedContent" aria-controls="navbarSupportedContent" aria-expanded="false" aria-label="Toggle navigation">
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className="collapse navbar-collapse" id="navbarSupportedContent">
          {/* show nav menus only when authenticated (and not while loading) */}
          {(!loading && user) && (
            <ul className="navbar-nav me-auto mb-2 mb-lg-0">
              <li className="nav-item">
                <Link className="nav-link" to="/home">Home</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link" to="/products">Products</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link" to="/orders">Orders</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link" to="/cart">Cart</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link" to="/categories">Categories</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link" to="/profile">Profile</Link>
              </li>
            </ul>
          )}

          <div className="d-flex align-items-center ms-auto">
            {loading ? (
              // while loading, avoid showing auth links to prevent flash
              <span className="text-muted small">&nbsp;</span>
            ) : user ? (
              <>
                <Link className="me-3 position-relative text-decoration-none" to="/cart" aria-label="Cart">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" className="bi bi-cart" viewBox="0 0 16 16">
                    <path d="M0 1.5A.5.5 0 0 1 .5 1h1a.5.5 0 0 1 .485.379L2.89 5H14.5a.5.5 0 0 1 .49.598l-1.5 6A.5.5 0 0 1 13 12H4a.5.5 0 0 1-.491-.408L1.01 2H.5a.5.5 0 0 1-.5-.5zM3.14 6l1.25 5h7.22l1.2-4.8H3.14z"/>
                    <path d="M5.5 13a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm6 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/>
                  </svg>
                  {cartCount > 0 && <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{fontSize: '0.65rem'}}>{cartCount}</span>}
                </Link>
                <span className="me-3">{user.name}</span>
                <button className="btn btn-outline-secondary btn-sm" onClick={handleLogout}>Logout</button>
              </>
            ) : (
              <>
                <Link className="btn btn-outline-primary btn-sm me-2" to="/">Login</Link>
                <Link className="btn btn-primary btn-sm" to="/register">Register</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
