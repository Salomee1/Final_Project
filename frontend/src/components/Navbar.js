import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";

export default function Navbar({ user, onLogout }) {
  const nav = useNavigate();

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" });
    onLogout();
    nav("/login");
  };

  return (
    <div className="nav">
      <div className="brand">
        <span className="dot" />
        <Link to={user ? "/dashboard" : "/login"}>Freelance</Link>
        {user && <span className="badge">{user.role}</span>}
      </div>

      <div className="btnRow">
        {!user ? (
          <>
            <Link className="btn" to="/login">
              Login
            </Link>
            <Link className="btn btnPrimary" to="/register">
              Create account
            </Link>
          </>
        ) : (
          <>
            <span className="badge">{user.email}</span>
            <button className="btn" onClick={logout}>
              Logout
            </button>
          </>
        )}
      </div>
    </div>
  );
}
