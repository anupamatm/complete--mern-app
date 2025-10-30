import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  
  const [submitted, setSubmitted] = useState(false);
  const { register, user, token, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && (token || user)) {
      navigate("/home");
    }
  }, [loading, token, user, navigate]);

  const validate = () => {
    const errs = {};
    if (!form.name) errs.name = "Name is required";
    if (!form.email) errs.email = "Email is required";
    else if (!form.email.includes("@")) errs.email = "Invalid email";
    if (!form.phone) errs.phone = "Phone is required";
    else if (!form.phone.startsWith("+")) errs.phone = "Phone should start with + and country code";
    if (!form.password) errs.password = "Password is required";
    else if (form.password.length < 6) errs.password = "Password must be at least 6 characters";
    return errs;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitted(true);
    const errs = validate();
    if (Object.keys(errs).length) return;
    try {
      const res = await register(form);
      alert(res.data.message);
    } catch (err) {
      alert(err?.response?.data?.message || err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form d-flex flex-column  gap-2 ">
      <h1 className="text-center">Register</h1>
    <input className="form-control" name="name" placeholder="Name" onChange={e => setForm(prev => ({...prev, [e.target.name]: e.target.value}))} />
    {submitted && validate().name && <div className="text-danger small">{validate().name}</div>}

    <input className="form-control" name="email" placeholder="Email" onChange={e => setForm(prev => ({...prev, [e.target.name]: e.target.value}))} />
    {submitted && validate().email && <div className="text-danger small">{validate().email}</div>}

    <input className="form-control" name="phone" placeholder="Phone (e.g. +1234567890)" onChange={e => setForm(prev => ({...prev, [e.target.name]: e.target.value}))} />
    {submitted && validate().phone && <div className="text-danger small">{validate().phone}</div>}

    <input className="form-control" type="password" name="password" placeholder="Password" onChange={e => setForm(prev => ({...prev, [e.target.name]: e.target.value}))} />
    {submitted && validate().password && <div className="text-danger small">{validate().password}</div>}

  <button className="btn btn-primary" type="submit">Register</button>
      <Link to="/">Login</Link>
    </form>
  );
}
