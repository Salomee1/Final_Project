import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";

export default function Register() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [role, setRole] = useState("CLIENT");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await api("/api/auth/register", {
        method: "POST",
        body: { name, role, email, password },
      });
      nav("/login");
    } catch (ex) {
      setErr(ex.message);
    }
  };

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: 560, margin: "0 auto" }}>
        <h1 className="title">Create account</h1>
        <p className="sub">Choose a role and get started.</p>

        <form onSubmit={submit}>
          <div style={{ marginBottom: 10 }}>
            <input
              className="input"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: 10 }}>
            <select
              className="input"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="CLIENT">Client</option>
              <option value="FREELANCER">Freelancer</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>

          <div style={{ marginBottom: 10 }}>
            <input
              className="input"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: 10 }}>
            <input
              className="input"
              placeholder="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="btnRow">
            <button className="btn btnPrimary" type="submit">
              Register
            </button>
            <Link className="btn" to="/login">
              Back to login
            </Link>
          </div>

          {err && <div className="error">Error: {err}</div>}
        </form>

        <div style={{ marginTop: 12 }} className="badge">
          Password safety is enforced by backend (recommended: 8+ chars, 1
          upper, 1 number, 1 symbol).
        </div>
      </div>
    </div>
  );
}
