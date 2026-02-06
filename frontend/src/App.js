import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./styles/theme.css";
import { api } from "./api";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ClientDashboard from "./pages/ClientDashboard";
import FreelancerDashboard from "./pages/FreelancerDashboard";
import AdminDashboard from "./pages/AdminDashboard";

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  const loadMe = async () => {
    try {
      const me = await api("/api/auth/me");
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setBooting(false);
    }
  };

  useEffect(() => {
    loadMe();
  }, []);

  if (booting) {
    return (
      <div className="container">
        <div className="card">Loading...</div>
      </div>
    );
  }

  const DashboardRouter = () => {
    if (!user) return <Navigate to="/login" replace />;
    if (user.role === "CLIENT") return <ClientDashboard user={user} />;
    if (user.role === "FREELANCER") return <FreelancerDashboard user={user} />;
    if (user.role === "ADMIN") return <AdminDashboard user={user} />;
    return (
      <div className="container">
        <div className="card">Unknown role</div>
      </div>
    );
  };

  return (
    <BrowserRouter>
      <div className="container">
        <Navbar user={user} onLogout={loadMe} />
      </div>

      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route path="/login" element={<Login onLogin={loadMe} />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute user={user}>
              <DashboardRouter />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
