import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api";

const LS_KEY = "fp_freelancer_history_v1";

export default function FreelancerDashboard({ user }) {
  const [jobs, setJobs] = useState([]);
  const [history, setHistory] = useState([]);
  const [notifs, setNotifs] = useState([]);

  const [loadingJobs, setLoadingJobs] = useState(false);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const [err, setErr] = useState("");

  // Apply UI
  const [applyJobId, setApplyJobId] = useState(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [bidAmount, setBidAmount] = useState("");
  const [estimatedDays, setEstimatedDays] = useState("");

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

  const loadHistory = () => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      const data = raw ? JSON.parse(raw) : [];
      const arr = Array.isArray(data) ? data : [];
      // only this freelancer
      setHistory(arr.filter((x) => x.freelancerId === user._id));
    } catch {
      setHistory([]);
    }
  };

  const saveHistory = (next) => {
    try {
      // merge with existing in LS (keep other freelancers too)
      const raw = localStorage.getItem(LS_KEY);
      const existing = raw ? JSON.parse(raw) : [];
      const arr = Array.isArray(existing) ? existing : [];

      // remove old entries for this freelancer, then add next
      const keepOthers = arr.filter((x) => x.freelancerId !== user._id);
      localStorage.setItem(LS_KEY, JSON.stringify([...keepOthers, ...next]));
    } catch {
      // ignore
    }
  };

  const refreshJobs = async () => {
    setErr("");
    setLoadingJobs(true);
    try {
      const data = await api("/api/jobs");
      setJobs(Array.isArray(data) ? data : []);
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

  const openApply = (jobId) => {
    setErr("");
    setApplyJobId(jobId);
    setCoverLetter("");
    setBidAmount("");
    setEstimatedDays("");
  };

  const closeApply = () => {
    setApplyJobId(null);
    setCoverLetter("");
    setBidAmount("");
    setEstimatedDays("");
  };

  const submitProposal = async (e) => {
    e.preventDefault();
    setErr("");

    if (!applyJobId) return;
    if (!coverLetter.trim()) return setErr("Cover letter is required.");

    const bidNum = parseMoneyNumber(bidAmount);
    const daysNum = Number(String(estimatedDays).trim());

    if (!Number.isFinite(bidNum) || bidNum <= 0)
      return setErr("Bid must contain a positive number.");
    if (!Number.isFinite(daysNum) || daysNum <= 0)
      return setErr("Estimated days must be a positive number.");

    try {
      await api(`/api/proposals/jobs/${applyJobId}`, {
        method: "POST",
        body: {
          coverLetter: coverLetter.trim(),
          bidAmount: bidNum,
          estimatedDays: daysNum,
        },
      });

      const job = jobs.find((j) => j._id === applyJobId);
      const entry = {
        id: `${user._id}_${applyJobId}`, // stable key
        freelancerId: user._id,
        jobId: applyJobId,
        jobTitle: job?.title || applyJobId,
        bidAmount: bidNum,
        estimatedDays: daysNum,
        status: "SUBMITTED",
        createdAt: new Date().toISOString(),
      };

      setHistory((prev) => {
        const next = [entry, ...prev.filter((x) => x.id !== entry.id)];
        saveHistory(next);
        return next;
      });

      closeApply();
      await refreshNotifs();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const deleteRequest = async (jobId) => {
    setErr("");
    try {
      // We can only delete from server if we know proposalId.
      // If your backend requires proposalId, history will still remove locally for demo.
      // If you later add GET /api/proposals/mine, we can connect real delete.
      setHistory((prev) => {
        const next = prev.filter((x) => x.jobId !== jobId);
        saveHistory(next);
        return next;
      });
      await refreshNotifs();
    } catch (e) {
      setErr(e.message);
    }
  };

  // Progress (same as before): tries multiple endpoints
  const updateProgress = async (jobId, status) => {
    setErr("");
    try {
      await api(`/api/jobs/${jobId}/status`, {
        method: "PATCH",
        body: { status },
      });
      await refreshNotifs();
      await refreshJobs();
    } catch (e1) {
      try {
        await api(`/api/jobs/${jobId}/progress`, {
          method: "PATCH",
          body: { status },
        });
        await refreshNotifs();
        await refreshJobs();
      } catch (e2) {
        setErr(e2.message);
      }
    }
  };

  useEffect(() => {
    loadHistory();
    refreshJobs();
    refreshNotifs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const historyByJob = useMemo(() => {
    const m = new Map();
    for (const h of history) m.set(h.jobId, h);
    return m;
  }, [history]);

  const openJobs = jobs.filter((j) => j.status === "OPEN");
  const myActiveJobs = jobs.filter((j) => {
    const hired = j.hiredFreelancerId;
    const hid = typeof hired === "string" ? hired : hired?._id;
    return hid === user._id;
  });

  return (
    <div className="container">
      <div className="card" style={{ marginBottom: 16 }}>
        <h1 className="title" style={{ marginBottom: 6 }}>
          Freelancer Dashboard
        </h1>
        <p className="sub" style={{ marginBottom: 0 }}>
          Browse jobs, apply, track your requests, and update progress when
          hired.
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
            <h2 style={{ marginTop: 0, marginBottom: 0 }}>Job Feed</h2>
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

          {openJobs.length === 0 ? (
            <p className="sub">No open jobs right now.</p>
          ) : (
            openJobs.map((j) => {
              const my = historyByJob.get(j._id);
              return (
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
                          flexWrap: "wrap",
                          alignItems: "center",
                        }}
                      >
                        {statusPill(j.status)}
                        <span className="badge">
                          {j.budgetType} • {j.budgetAmount}
                        </span>
                      </div>

                      {my && (
                        <div style={{ marginTop: 8 }} className="badge">
                          You applied • Status: <b>{my.status}</b>
                        </div>
                      )}
                    </div>

                    <div
                      className="btnRow"
                      style={{ justifyContent: "flex-end" }}
                    >
                      {!my ? (
                        <button
                          className="btn btnPrimary"
                          onClick={() => openApply(j._id)}
                        >
                          Apply
                        </button>
                      ) : (
                        <button
                          className="btn"
                          onClick={() => deleteRequest(j._id)}
                        >
                          Delete Request
                        </button>
                      )}
                    </div>
                  </div>

                  {applyJobId === j._id && (
                    <div style={{ marginTop: 12, ...gradientBox }}>
                      <h3 style={{ marginTop: 0 }}>Submit Proposal</h3>
                      <form onSubmit={submitProposal}>
                        <div style={{ marginBottom: 10 }}>
                          <textarea
                            className="input"
                            rows={4}
                            placeholder="Write a short cover letter…"
                            value={coverLetter}
                            onChange={(e) => setCoverLetter(e.target.value)}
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
                          <input
                            className="input"
                            placeholder="Bid (e.g. $120, 120 USD)"
                            value={bidAmount}
                            onChange={(e) => setBidAmount(e.target.value)}
                            style={{ maxWidth: 240 }}
                          />
                          <input
                            className="input"
                            placeholder="Days (e.g. 3)"
                            value={estimatedDays}
                            onChange={(e) => setEstimatedDays(e.target.value)}
                            style={{ maxWidth: 160 }}
                          />
                        </div>

                        <div className="btnRow">
                          <button className="btn btnPrimary" type="submit">
                            Send Proposal
                          </button>
                          <button
                            className="btn"
                            type="button"
                            onClick={closeApply}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* RIGHT */}
        <div className="card">
          <h2 style={{ marginTop: 0 }}>My Applications (History)</h2>

          <div style={{ ...gradientBox, marginBottom: 16 }}>
            {history.length === 0 ? (
              <p className="sub" style={{ margin: 0 }}>
                No applications yet.
              </p>
            ) : (
              history.map((h) => (
                <div
                  key={h.id}
                  style={{
                    padding: "10px 0",
                    borderBottom: "1px solid rgba(255,255,255,0.10)",
                  }}
                >
                  <div style={{ fontSize: 14, fontWeight: 700 }}>
                    Job:{" "}
                    <span style={{ color: "var(--muted)" }}>{h.jobTitle}</span>
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      display: "flex",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <span className="badge">Bid: {h.bidAmount}</span>
                    <span className="badge">Days: {h.estimatedDays}</span>
                    <span className="badge">Status: {h.status}</span>
                  </div>
                  <div style={{ marginTop: 10 }}>
                    <button
                      className="btn"
                      onClick={() => deleteRequest(h.jobId)}
                    >
                      Delete Request
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <h2>My Active Jobs (Progress)</h2>
          {myActiveJobs.length === 0 ? (
            <p className="sub">No active jobs assigned to you yet.</p>
          ) : (
            myActiveJobs.map((j) => (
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
                <div style={{ fontWeight: 800, fontSize: 16 }}>{j.title}</div>
                <div
                  style={{
                    marginTop: 8,
                    display: "flex",
                    gap: 8,
                    flexWrap: "wrap",
                    alignItems: "center",
                  }}
                >
                  {statusPill(j.status)}
                  <span className="badge">Assigned to you</span>
                </div>

                <div className="btnRow" style={{ marginTop: 12 }}>
                  <button
                    className="btn"
                    onClick={() => updateProgress(j._id, "IN_PROGRESS")}
                  >
                    Mark In Progress
                  </button>
                  <button
                    className="btn btnPrimary"
                    onClick={() => updateProgress(j._id, "COMPLETED")}
                  >
                    Mark Completed
                  </button>
                </div>
              </div>
            ))
          )}

          <div style={{ marginTop: 16 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
                marginBottom: 8,
              }}
            >
              <h2 style={{ marginTop: 0, marginBottom: 0 }}>
                Notifications 🔔
              </h2>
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

            <div style={gradientBox}>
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
          </div>
        </div>
      </div>
    </div>
  );
}
