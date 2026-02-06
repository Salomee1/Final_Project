import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import loginIllustration from "../assets/login-illustration.png";

export default function Login({ onLogin }) {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: { email, password },
      });
      await onLogin();
      nav("/dashboard");
    } catch (ex) {
      setErr(ex.message);
    }
  };

  return (
    <div className="container">
      <div className="grid2">
        {/* LEFT CARD — MOTIVATION + LOGIN */}
        <div className="card">
          <h1 className="title">Welcome back</h1>

          <p className="sub">
            Build meaningful projects, collaborate with the right people, and
            turn ideas into real results.
          </p>

          <div
            style={{
              marginBottom: 18,
              padding: 14,
              borderRadius: 14,
              background:
                "linear-gradient(135deg, rgba(124,58,237,0.22), rgba(34,211,238,0.18))",
              border: "1px solid rgba(255,255,255,0.18)",
            }}
          >
            <p style={{ margin: 0, fontSize: 14, color: "var(--muted)" }}>
              ✨ One platform
              <br />
              ✨ Real collaboration
              <br />✨ Real opportunities
            </p>
          </div>

          <form onSubmit={submit}>
            <div style={{ marginBottom: 10 }}>
              <input
                className="input"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div style={{ marginBottom: 14 }}>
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
                Login
              </button>
              <Link className="btn" to="/register">
                Create account
              </Link>
            </div>

            {err && <div className="error">Error: {err}</div>}
          </form>
        </div>

        {/* RIGHT SIDE — IMAGE ONLY */}
        <div
          className="card"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 30,
          }}
        >
          <img
            src={loginIllustration}
            alt="Collaboration illustration"
            style={{
              maxWidth: "100%",
              height: "auto",
              filter: "drop-shadow(0 20px 40px rgba(0,0,0,0.35))",
            }}
          />
        </div>
      </div>
    </div>
  );
}
