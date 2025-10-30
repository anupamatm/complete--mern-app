import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="card p-4" style={{ width: 400 }}>
      <h2>Profile</h2>
      <div className="mb-2"><strong>Name:</strong> {user.name}</div>
      <div className="mb-2"><strong>Email:</strong> {user.email}</div>
      {user.phone && <div className="mb-2"><strong>Phone:</strong> {user.phone}</div>}

      <div className="mt-3 d-flex gap-2">
        <button className="btn btn-outline-secondary" onClick={() => navigate('/home')}>Back</button>
        <button className="btn btn-outline-danger" onClick={handleLogout}>Logout</button>
      </div>
    </div>
  );
}
