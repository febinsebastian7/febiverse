"use client";

import { useCallback, useEffect, useState } from "react";

const STATUS_TABS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
];

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    });
  } catch {
    return String(iso);
  }
}

function Stars({ rating }) {
  const safe = Math.min(5, Math.max(1, Math.round(Number(rating || 5))));
  return (
    <span style={{ letterSpacing: "2px", fontSize: 13 }} aria-label={`${safe} out of 5 stars`}>
      {"★".repeat(safe)}
      <span style={{ opacity: 0.28 }}>{"★".repeat(5 - safe)}</span>
    </span>
  );
}

export default function AdminReviewsPanel({ onNotify }) {
  const [reviews, setReviews] = useState([]);
  const [counts, setCounts] = useState({ all: 0, pending: 0, approved: 0, rejected: 0 });
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [previewReview, setPreviewReview] = useState(null);
  const [busyId, setBusyId] = useState("");

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = filter !== "all" ? `?status=${encodeURIComponent(filter)}` : "";
      const res = await fetch(`/api/admin/reviews${query}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to load client reviews.");
        return;
      }
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      if (data.counts) setCounts(data.counts);
    } catch {
      setError("Network error while loading client reviews.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const updateStatus = async (id, nextStatus) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify?.(data.error || "Failed to update review status.", "error");
        return;
      }
      if (previewReview?.id === id) {
        setPreviewReview(data.review);
      }
      onNotify?.(`Review marked ${nextStatus}.`);
      await loadReviews();
    } catch {
      onNotify?.("Network error updating review.", "error");
    } finally {
      setBusyId("");
    }
  };

  const removeReview = async (review) => {
    if (!window.confirm(`Delete review from ${review.clientName}? This cannot be undone.`)) {
      return;
    }
    setBusyId(review.id);
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(review.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        onNotify?.(data.error || "Failed to delete review.", "error");
        return;
      }
      if (previewReview?.id === review.id) setPreviewReview(null);
      onNotify?.("Review deleted.");
      await loadReviews();
    } catch {
      onNotify?.("Network error deleting review.", "error");
    } finally {
      setBusyId("");
    }
  };

  return (
    <section className="admin-panel">
      <div className="admin-panel__head">
        <h2>Client Reviews ({counts.all})</h2>
        <button type="button" className="admin-btn" onClick={loadReviews}>
          Refresh
        </button>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`admin-btn ${filter === tab.id ? "admin-btn--primary" : ""}`}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label} ({counts[tab.id] ?? 0})
          </button>
        ))}
      </div>

      {error && <div className="admin-banner admin-banner--error">{error}</div>}

      {loading ? (
        <p className="admin-empty">Loading client reviews…</p>
      ) : reviews.length === 0 ? (
        <p className="admin-empty">
          No {filter === "all" ? "" : `${filter} `}client reviews yet. Share{" "}
          <strong>https://febiverse.com/#client-review</strong> with clients after project
          completion.
        </p>
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          {reviews.map((review) => (
            <article
              key={review.id}
              style={{
                padding: 18,
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 12,
                background: "rgba(255,255,255,0.02)",
                display: "grid",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 10 }}>
                <div>
                  <strong style={{ display: "block", fontSize: 15, color: "#fff" }}>
                    {review.clientName}
                  </strong>
                  <span style={{ fontSize: 12.5, color: "#9ea4b0" }}>
                    {review.businessName ? `${review.businessName} · ` : ""}
                    {review.websiteDomain ? (
                      <a
                        href={review.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#d7dae0", textDecoration: "underline" }}
                      >
                        {review.websiteDomain} ↗
                      </a>
                    ) : (
                      review.websiteUrl
                    )}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Stars rating={review.rating} />
                  <span className={`admin-badge admin-badge--${review.status}`}>
                    {review.status}
                  </span>
                </div>
              </div>

              <p style={{ margin: 0, color: "#d7dae0", fontSize: 13.5, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                &ldquo;{review.reviewText}&rdquo;
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, paddingTop: 6, borderTop: "1px solid rgba(255,255,255,0.07)" }}>
                <span style={{ fontSize: 11.5, color: "#8a8f99" }}>
                  Submitted {formatDate(review.createdAt)}
                  {review.approvedAt ? ` · Approved ${formatDate(review.approvedAt)}` : ""}
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() => setPreviewReview(review)}
                  >
                    Preview
                  </button>
                  {review.status !== "approved" && (
                    <button
                      type="button"
                      className="admin-btn admin-btn--primary"
                      disabled={busyId === review.id}
                      onClick={() => updateStatus(review.id, "approved")}
                    >
                      Approve
                    </button>
                  )}
                  {review.status === "approved" && (
                    <button
                      type="button"
                      className="admin-btn"
                      disabled={busyId === review.id}
                      onClick={() => updateStatus(review.id, "pending")}
                    >
                      Revoke Approval
                    </button>
                  )}
                  {review.status !== "rejected" && (
                    <button
                      type="button"
                      className="admin-btn"
                      disabled={busyId === review.id}
                      onClick={() => updateStatus(review.id, "rejected")}
                    >
                      Reject
                    </button>
                  )}
                  <button
                    type="button"
                    className="admin-btn admin-btn--danger"
                    disabled={busyId === review.id}
                    onClick={() => removeReview(review)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {previewReview && (
        <div
          className="admin-drawer-backdrop"
          onClick={(e) => e.target === e.currentTarget && setPreviewReview(null)}
        >
          <aside className="admin-drawer">
            <div className="admin-drawer__head">
              <div>
                <span className={`admin-badge admin-badge--${previewReview.status}`}>
                  {previewReview.status}
                </span>
                <h2>{previewReview.clientName}</h2>
                <p style={{ margin: 0, color: "#9ea4b0", fontSize: 13 }}>
                  {previewReview.businessName || "Client Website"}
                </p>
              </div>
              <button
                type="button"
                className="admin-btn"
                onClick={() => setPreviewReview(null)}
              >
                Close
              </button>
            </div>

            <div style={{ marginTop: 18, padding: 20, border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, background: "#050506" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                <div>
                  <strong style={{ display: "block", color: "#fff", fontSize: 15 }}>
                    {previewReview.clientName}
                  </strong>
                  {previewReview.businessName && (
                    <span style={{ display: "block", color: "#9ea4b0", fontSize: 12.5 }}>
                      {previewReview.businessName}
                    </span>
                  )}
                </div>
                <Stars rating={previewReview.rating} />
              </div>
              <p style={{ margin: "14px 0", color: "#e6e8ec", fontSize: 14, lineHeight: 1.65 }}>
                &ldquo;{previewReview.reviewText}&rdquo;
              </p>
              {previewReview.websiteDomain && (
                <a
                  href={previewReview.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#9ea4b0", fontSize: 12.5, textDecoration: "underline" }}
                >
                  {previewReview.websiteDomain} ↗
                </a>
              )}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 18 }}>
              {previewReview.status !== "approved" && (
                <button
                  type="button"
                  className="admin-btn admin-btn--primary"
                  onClick={() => updateStatus(previewReview.id, "approved")}
                >
                  Approve &amp; Publish
                </button>
              )}
              {previewReview.status === "approved" && (
                <button
                  type="button"
                  className="admin-btn"
                  onClick={() => updateStatus(previewReview.id, "pending")}
                >
                  Revoke Approval
                </button>
              )}
              {previewReview.status !== "rejected" && (
                <button
                  type="button"
                  className="admin-btn"
                  onClick={() => updateStatus(previewReview.id, "rejected")}
                >
                  Reject
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
