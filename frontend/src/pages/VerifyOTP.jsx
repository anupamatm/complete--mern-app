import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function VerifyOTP() {
  const [otp, setOtp] = useState("");
  const location = useLocation();
  const { pendingEmail } = useAuth();
  const email = location?.state?.email || pendingEmail;
  const navigate = useNavigate();
  const { verifyOTP } = useAuth();

  const handleSubmit = async e => {
    e.preventDefault();
    try {
      const res = await verifyOTP(email, otp);
      alert(res.data.message);
      if (res.status === 200) {
        navigate("/home");
      }
    } catch (err) {
      alert(err?.response?.data?.message || err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input placeholder="Enter OTP" onChange={e => setOtp(e.target.value)} />
      <button type="submit">Verify OTP</button>
    </form>
  );
}
