import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api";

export default function ClientDashboard({ user }) {
  const [jobs, setJobs] = useState([]);
  const [notifs, setNotifs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [proposals, setProposals] = useState([]);

  const [loadingJobs, setLoadingJobs] = useState(false);
  const [loadingProps, setLoadingProps] = useState(false);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const [err, setErr] = useState("");

  // Post job form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budgetType, setBudgetType] = useState("FIXED");
  const [budgetAmount, setBudgetAmount] = useState("");

  const selectedJob = useMemo(
    () => jobs.find((j) => j._id === selectedJobId) || null,
    [jobs, selectedJobId],
  );

  const gradientBox = {
    background:
      "linear-gradient(135deg, rgba(124,58,237,0.22), rgba(34,211,238,0.16))",
    border: "1px solid rgba(255,255,255,0.16)",
    borderRadius: 16,
    padding: 14,
  };

  const statusPill = (status) => {
    const base = {
      display: "inline-block",
      padding: "6px 10px",
      borderRadius: 999,
      border: "1px solid rgba(255,255,255,0.18)",
      background: "rgba(255,255,255,0.06)",
      fontSize: 12,
      color: "var(--muted)",
    };
    return <span style={base}>{status}</span>;
  };

  const parseMoneyNumber = (input) => {
    const s = String(input || "").trim();
    const match = s.match(/-?\d+(\.\d+)?/);
    if (!match) return NaN;
    return Number(match[0]);
  };

  // ✅ helper: try multiple endpoints until one works
  const tryRequests = async (attempts) => {
    let lastErr = null;
    for (const fn of attempts) {
      try {
        return await fn();
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error("Request failed");
  };

  const refreshJobs = async () => {
    setErr("");
    setLoadingJobs(true);
    try {
      const all = await api("/api/jobs");
      const mine = Array.isArray(all)
        ? all.filter((j) => {
            const cid =
              typeof j.clientId === "string" ? j.clientId : j.clientId?._id;
            return cid === user._id;
          })
        : [];
      setJobs(mine);
    } catch (e) {
      setErr(e.message);
      setJobs([]);
    } finally {
      setLoadingJobs(false);
    }
  };

  const refreshNotifs = async () => {
    setErr("");
    setLoadingNotifs(true);
    try {
      const data = await api("/api/notifications");
      setNotifs(Array.isArray(data) ? data : []);
    } catch {
      setNotifs([]);
    } finally {
      setLoadingNotifs(false);
    }
  };

  const openProposals = async (jobId) => {
    setErr("");
    setSelectedJobId(jobId);
    setLoadingProps(true);
    try {
      const data = await api(`/api/proposals/jobs/${jobId}`);
      setProposals(Array.isArray(data) ? data : []);
    } catch (e) {
      setProposals([]);
      setErr(e.message);
    } finally {
      setLoadingProps(false);
    }
  };

  const submitJob = async (e) => {
    e.preventDefault();
    setErr("");

    if (!title.trim() || !description.trim()) {
      setErr("Title and description are required.");
      return;
    }

    const amountNum = parseMoneyNumber(budgetAmount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setErr(
        "Budget amount must contain a positive number (e.g. $150, 150 USD, €200).",
      );
      return;
    }

    try {
      await api("/api/jobs", {
        method: "POST",
        body: {
          title: title.trim(),
          description: description.trim(),
          budgetType,
          budgetAmount: amountNum,
        },
      });

      setTitle("");
      setDescription("");
      setBudgetAmount("");

      await refreshJobs();
      await refreshNotifs();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const deleteJob = async (jobId) => {
    setErr("");
    try {
      await tryRequests([
        () => api(`/api/jobs/${jobId}`, { method: "DELETE" }),
        () => api(`/api/jobs/${jobId}/cancel`, { method: "DELETE" }),
        () => api(`/api/jobs/${jobId}/cancel`, { method: "POST" }),
      ]);

      if (selectedJobId === jobId) {
        setSelectedJobId(null);
        setProposals([]);
      }
      await refreshJobs();
      await refreshNotifs();
    } catch (e) {
      setErr(e.message);
    }
  };

  const acceptProposal = async (jobId, proposalId) => {
    setErr("");
    try {
      // ✅ try common "hire" endpoints
      await tryRequests([
        () =>
          api(`/api/jobs/${jobId}/hire`, {
            method: "POST",
            body: { proposalId },
          }),
        () =>
          api(`/api/jobs/${jobId}/hire-freelancer`, {
            method: "POST",
            body: { proposalId },
          }),
        () =>
          api(`/api/jobs/${jobId}/accept`, {
            method: "POST",
            body: { proposalId },
          }),
        () =>
          api(`/api/proposals/${proposalId}/accept`, {
            method: "POST",
          }),
        () =>
          api(`/api/proposals/${proposalId}/status`, {
            method: "PATCH",
            body: { status: "ACCEPTED" },
          }),
      ]);

      await refreshJobs();
      await openProposals(jobId);
      await refreshNotifs();
    } catch (e) {
      setErr(e.message);
    }
  };

  const rejectProposal = async (proposalId, jobId) => {
    setErr("");
    try {
      await tryRequests([
        () =>
          api(`/api/proposals/${proposalId}/status`, {
            method: "PATCH",
            body: { status: "REJECTED" },
          }),
        () =>
          api(`/api/proposals/${proposalId}/reject`, {
            method: "POST",
          }),
        () => api(`/api/proposals/${proposalId}`, { method: "DELETE" }),
      ]);

      await openProposals(jobId);
      await refreshNotifs();
    } catch (e) {
      setErr(e.message);
    }
  };

  const deleteProposal = async (proposalId, jobId) => {
    setErr("");
    try {
      await tryRequests([
        () => api(`/api/proposals/${proposalId}`, { method: "DELETE" }),
        () => api(`/api/proposals/${proposalId}/delete`, { method: "POST" }),
      ]);
      await openProposals(jobId);
      await refreshNotifs();
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    refreshJobs();
    refreshNotifs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="container">
      <div className="card" style={{ marginBottom: 16 }}>
        <h1 className="title" style={{ marginBottom: 6 }}>
          Client Dashboard
        </h1>
        <p className="sub" style={{ marginBottom: 0 }}>
          Post jobs, review proposals, hire freelancers, and track progress.
        </p>
      </div>

      {err && (
        <div className="error" style={{ marginBottom: 16 }}>
          Error: {err}
        </div>
      )}

      <div className="grid2">
        {/* LEFT */}
        <div className="card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
              marginBottom: 8,
            }}
          >
            <h2 style={{ marginTop: 0, marginBottom: 0 }}>Post a Job</h2>

            <button
              className="btn"
              onClick={refreshJobs}
              disabled={loadingJobs}
              style={{
                marginLeft: "auto",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {loadingJobs ? "Refreshing..." : "Refresh Jobs"}
            </button>
          </div>

          <div style={gradientBox}>
            <form onSubmit={submitJob}>
              <div style={{ marginBottom: 10 }}>
                <input
                  className="input"
                  placeholder="Job title (e.g., Build a landing page)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div style={{ marginBottom: 10 }}>
                <textarea
                  className="input"
                  rows={4}
                  placeholder="Describe what you need, requirements, and deadline…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  style={{ resize: "vertical" }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 10,
                  flexWrap: "wrap",
                  marginBottom: 12,
                }}
              >
                <select
                  className="input"
                  value={budgetType}
                  onChange={(e) => setBudgetType(e.target.value)}
                >
                  <option value="FIXED">Fixed</option>
                  <option value="HOURLY">Hourly</option>
                </select>

                <input
                  className="input"
                  placeholder="Budget (e.g. $150, 150 USD, €200)"
                  value={budgetAmount}
                  onChange={(e) => setBudgetAmount(e.target.value)}
                  style={{ maxWidth: 260 }}
                />
              </div>

              <div className="btnRow">
                <button className="btn btnPrimary" type="submit">
                  Publish Job
                </button>
                <span className="badge">
                  Visible to freelancers immediately
                </span>
              </div>
            </form>
          </div>

          <h2 style={{ marginTop: 18 }}>My Jobs (History)</h2>

          {jobs.length === 0 ? (
            <p className="sub">No jobs yet — post one above.</p>
          ) : (
            jobs.map((j) => (
              <div
                key={j._id}
                style={{
                  border: "1px solid rgba(255,255,255,0.14)",
                  background: "rgba(255,255,255,0.05)",
                  borderRadius: 16,
                  padding: 14,
                  marginBottom: 12,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>
                      {j.title}
                    </div>
                    <div style={{ color: "var(--muted)", marginTop: 4 }}>
                      {j.description}
                    </div>
                    <div
                      style={{
                        marginTop: 8,
                        display: "flex",
                        gap: 8,
                        alignItems: "center",
                        flexWrap: "wrap",
                      }}
                    >
                      {statusPill(j.status)}
                      <span className="badge">
                        {j.budgetType} • {j.budgetAmount}
                      </span>
                    </div>
                  </div>

                  <div
                    className="btnRow"
                    style={{ justifyContent: "flex-end" }}
                  >
                    <button
                      className="btn"
                      onClick={() => openProposals(j._id)}
                    >
                      Review Proposals
                    </button>
                    <button className="btn" onClick={() => deleteJob(j._id)}>
                      Delete Job
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* RIGHT */}
        <div className="card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
              marginBottom: 8,
            }}
          >
            <h2 style={{ marginTop: 0, marginBottom: 0 }}>Notifications 🔔</h2>

            <button
              className="btn"
              onClick={refreshNotifs}
              disabled={loadingNotifs}
              style={{
                marginLeft: "auto",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {loadingNotifs ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          <div style={{ ...gradientBox, marginBottom: 16 }}>
            {notifs.length === 0 ? (
              <p className="sub" style={{ margin: 0 }}>
                No notifications yet.
              </p>
            ) : (
              notifs.map((n) => (
                <div
                  key={n._id}
                  style={{
                    padding: "10px 0",
                    borderBottom: "1px solid rgba(255,255,255,0.10)",
                  }}
                >
                  <div style={{ fontSize: 14 }}>
                    {n.isRead ? "✓ " : "🔔 "}
                    {n.message}
                  </div>
                  {n.createdAt && (
                    <div
                      style={{
                        marginTop: 4,
                        fontSize: 12,
                        color: "var(--muted)",
                      }}
                    >
                      {new Date(n.createdAt).toLocaleString()}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <h2>Review Proposals</h2>
          {!selectedJob ? (
            <p className="sub">Select a job and click “Review Proposals”.</p>
          ) : (
            <>
              <div style={{ marginBottom: 10 }} className="badge">
                Job: <b>{selectedJob.title}</b> •{" "}
                {statusPill(selectedJob.status)}
              </div>

              {loadingProps ? (
                <p className="sub">Loading proposals…</p>
              ) : proposals.length === 0 ? (
                <p className="sub">No proposals for this job yet.</p>
              ) : (
                proposals.map((p) => (
                  <div
                    key={p._id}
                    style={{
                      border: "1px solid rgba(255,255,255,0.14)",
                      background: "rgba(255,255,255,0.05)",
                      borderRadius: 16,
                      padding: 14,
                      marginBottom: 12,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 10,
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 800 }}>
                          Freelancer:{" "}
                          <span style={{ color: "var(--text)" }}>
                            {typeof p.freelancerId === "object"
                              ? p.freelancerId?.email ||
                                p.freelancerId?.name ||
                                p.freelancerId?._id
                              : p.freelancerId}
                          </span>
                        </div>

                        <div style={{ marginTop: 6, color: "var(--muted)" }}>
                          {p.coverLetter}
                        </div>

                        <div
                          style={{
                            marginTop: 10,
                            display: "flex",
                            gap: 8,
                            flexWrap: "wrap",
                          }}
                        >
                          <span className="badge">Bid: {p.bidAmount}</span>
                          <span className="badge">Days: {p.estimatedDays}</span>
                          <span className="badge">Status: {p.status}</span>
                        </div>
                      </div>

                      <div
                        className="btnRow"
                        style={{ justifyContent: "flex-end" }}
                      >
                        <button
                          className="btn btnPrimary"
                          onClick={() => acceptProposal(selectedJob._id, p._id)}
                        >
                          Accept
                        </button>

                        <button
                          className="btn"
                          onClick={() => rejectProposal(p._id, selectedJob._id)}
                        >
                          Reject
                        </button>

                        <button
                          className="btn"
                          onClick={() => deleteProposal(p._id, selectedJob._id)}
                        >
                          Delete Proposal
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
