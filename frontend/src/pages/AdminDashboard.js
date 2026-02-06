import React from "react";

export default function AdminDashboard({ user }) {
  return (
    <div className="container">
      <div className="card">
        <h1 className="title">Admin Dashboard</h1>
        <p className="sub">User moderation, job oversight, reports.</p>
        <div className="badge">Logged in: {user.email}</div>
      </div>
    </div>
  );
}
