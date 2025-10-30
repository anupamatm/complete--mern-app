import React, { createContext, useContext, useEffect, useState } from "react";
import api, { setAuthToken } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("token"));
    } catch {
      return null;
    }
  });
  const [user, setUser] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("user"));
      return saved || null;
    } catch {
      return null;
    }
  });
  const [pendingEmail, setPendingEmail] = useState(null); // used for OTP flow
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setAuthToken(token);

    // When token changes, decode it and populate user state
    if (token) {
      const decoded = decodeToken(token);
      const payloadUser = decoded?.user || decoded || null;
      setUser(payloadUser);
      try {
        localStorage.setItem("user", JSON.stringify(payloadUser));
      } catch (e) {
        console.warn("AuthContext: failed to persist user", e);
      }
    } else {
      setUser(null);
      try {
        localStorage.removeItem("user");
      } catch (e) {
        console.warn("AuthContext: failed to remove user", e);
      }
    }
  }, [token]);

  // On mount, if there's no access token but there may be a refresh cookie, try to refresh
  useEffect(() => {
    let mounted = true;
    async function tryRefresh() {
      if (token) {
        if (mounted) setLoading(false);
        return;
      }
      try {
        const res = await api.post('/api/auth/refresh', {}, { withCredentials: true });
        if (res?.status === 200 && res.data?.accessToken) {
          if (!mounted) return;
          setToken(res.data.accessToken);
          try {
            localStorage.setItem('token', JSON.stringify(res.data.accessToken));
          } catch (e) {
            console.warn('AuthContext: failed to persist token after refresh', e);
          }
        }
      } catch {
        // ignore - no valid refresh
      } finally {
        if (mounted) setLoading(false);
      }
    }
    tryRefresh();
    return () => { mounted = false; };
  }, [token]);

  // Decode JWT payload (no signature verification). Returns null on error.
  function decodeToken(jwt) {
    if (!jwt) return null;
    try {
      const parts = jwt.split(".");
      if (parts.length !== 3) return null;
      let payload = parts[1];
      // Replace base64url chars
      payload = payload.replace(/-/g, "+").replace(/_/g, "/");
      // Add padding if necessary
      while (payload.length % 4 !== 0) payload += "=";
      const decoded = atob(payload);
      try {
        return JSON.parse(decoded);
      } catch (e) {
        // fallback: try decodeURIComponent trick
        try {
          const json = decodeURIComponent(decoded.split("").map(function(c) {
            return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
          }).join(""));
          return JSON.parse(json);
        } catch (ee) {
          console.warn("AuthContext.decodeToken: fallback parse failed", ee);
          return null;
        }
      }
    } catch (err) {
      console.warn("AuthContext.decodeToken error", err);
      return null;
    }
  }

  const login = async (form) => {
    // login endpoint usually triggers OTP email and does not return token yet
    const res = await api.post("/api/auth/login", form);
    setPendingEmail(form.email);
    return res;
  };

  const register = async (form) => {
    const res = await api.post("/api/auth/register", form);
    return res;
  };

  const verifyOTP = async (email, otp) => {
    const res = await api.post("/api/auth/verify-otp", { email, otp });
    // backend returns accessToken and sets refreshToken cookie
    if (res?.status === 200 && res.data?.accessToken) {
      const accessToken = res.data.accessToken;
      setToken(accessToken);
      try {
        localStorage.setItem("token", JSON.stringify(accessToken));
      } catch (e) {
        console.warn("AuthContext: failed to persist token", e);
      }
      setPendingEmail(null);
    }
    return res;
  };

  const logout = () => {
    // tell backend to clear refresh cookie and stored refresh token
    api.post("/api/auth/logout").catch(() => {});
    setToken(null);
    setUser(null);
    setPendingEmail(null);
    try {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    } catch (e) {
      console.warn("AuthContext.logout: failed to clear storage", e);
    }
    setAuthToken(null);
  };

  return (
    <AuthContext.Provider value={{ token, user, pendingEmail, loading, login, register, verifyOTP, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
