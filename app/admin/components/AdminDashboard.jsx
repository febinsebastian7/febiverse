"use client";

import { useCallback, useEffect, useState } from "react";
import { applicationStatusMeta } from "../../site";
import { ApplicationsOverTimeChart, HorizontalDistribution } from "./AdminCharts";
import AdminReviewsPanel from "./AdminReviewsPanel";

const APP_STATUSES = ["new", "reviewing", "shortlisted", "interview", "accepted", "rejected"];
const ENQ_STATUSES = ["new", "reviewing", "contacted", "completed"];

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: "grid" },
  { id: "applications", label: "Applications", icon: "users" },
  { id: "opportunities", label: "Opportunities", icon: "briefcase" },
  { id: "enquiries", label: "Project Enquiries", icon: "mail" },
  { id: "reviews", label: "Client Reviews", icon: "star" },
  { id: "content", label: "Website Content", icon: "layers" },
  { id: "appearance", label: "Appearance", icon: "palette" },
  { id: "settings", label: "Settings", icon: "settings" },
];

function NavIcon({ type }) {
  if (type === "grid") {
    return (
      <svg viewBox="0 0 24 24">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </svg>
    );
  }
  if (type === "users") {
    return (
      <svg viewBox="0 0 24 24">
        <circle cx="9" cy="7.5" r="3.5" />
        <path d="M2.5 19.5c0-3.2 2.9-5.5 6.5-5.5s6.5 2.3 6.5 5.5" />
        <circle cx="17.5" cy="9" r="2.5" />
        <path d="M17.5 14c2.2 0 4 1.5 4 4" />
      </svg>
    );
  }
  if (type === "briefcase") {
    return (
      <svg viewBox="0 0 24 24">
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      </svg>
    );
  }
  if (type === "mail") {
    return (
      <svg viewBox="0 0 24 24">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
      </svg>
    );
  }
  if (type === "star") {
    return (
      <svg viewBox="0 0 24 24">
        <path d="m12 3.2 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17.1 6.6 20l1-6.1-4.4-4.3 6.1-.9L12 3.2Z" />
      </svg>
    );
  }
  if (type === "layers") {
    return (
      <svg viewBox="0 0 24 24">
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="m3 12 9 5 9-5M3 16.5l9 5 9-5" />
      </svg>
    );
  }
  if (type === "palette") {
    return (
      <svg viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9" />
        <circle cx="9" cy="9.5" r="1" fill="currentColor" />
        <circle cx="14.5" cy="8.5" r="1" fill="currentColor" />
        <circle cx="16" cy="13.5" r="1" fill="currentColor" />
      </svg>
    );
  }
  if (type === "logout") {
    return (
      <svg viewBox="0 0 24 24">
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="m16 17 5-5-5-5M21 12H9" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1" />
    </svg>
  );
}

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(iso).slice(0, 10);
  }
}

function formatDateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(iso);
  }
}

export default function AdminDashboard() {
  const [authState, setAuthState] = useState({
    loading: true,
    authenticated: false,
    configured: true,
    config: null,
    system: null,
    user: null,
  });

  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);

  const [activeTab, setActiveTab] = useState("overview");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Data states
  const [overview, setOverview] = useState(null);
  const [applications, setApplications] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [settings, setSettings] = useState(null);
  const [listState, setListState] = useState({
    appsLoading: false,
    appsError: "",
    enqLoading: false,
    enqError: "",
  });

  // Application filters & drawer
  const [appFilters, setAppFilters] = useState({
    search: "",
    position: "",
    status: "",
    from: "",
    to: "",
    archived: "false",
    sort: "newest",
  });
  const [selectedIds, setSelectedIds] = useState([]);
  const [activeApp, setActiveApp] = useState(null);
  const [appNotesDraft, setAppNotesDraft] = useState("");
  const [appStatusNote, setAppStatusNote] = useState("");

  // Opportunities editor
  const [editingOpp, setEditingOpp] = useState(null);

  // Enquiries filters & drawer
  const [enqFilter, setEnqFilter] = useState({ search: "", status: "" });
  const [activeEnq, setActiveEnq] = useState(null);
  const [enqNotesDraft, setEnqNotesDraft] = useState("");

  // Content editor sub-tab
  const [contentSubTab, setContentSubTab] = useState("general");
  const [savingSettings, setSavingSettings] = useState(false);

  const showToast = useCallback((message, isError = false) => {
    setToast({ message, isError });
    window.setTimeout(() => setToast(null), 3200);
  }, []);

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/auth/me", { cache: "no-store" });
      const data = await res.json();
      setAuthState({
        loading: false,
        authenticated: Boolean(data.authenticated),
        configured: data.configured !== false,
        config: data.config || null,
        system: data.system || null,
        user: data.user || null,
      });
    } catch {
      setAuthState((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) setOverview(await res.json());
    } catch {
      // Non-fatal; user can retry via tab switch
    }
  }, []);

  const loadApplications = useCallback(async () => {
    setListState((prev) => ({ ...prev, appsLoading: true, appsError: "" }));
    try {
      const params = new URLSearchParams();
      Object.entries(appFilters).forEach(([k, v]) => {
        if (v) params.set(k, v);
      });
      const res = await fetch(`/api/admin/applications?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setListState((prev) => ({
          ...prev,
          appsLoading: false,
          appsError: data.error || "Unable to load applications.",
        }));
        return;
      }
      const data = await res.json();
      setApplications(data.applications || []);
      setSelectedIds([]);
      setListState((prev) => ({ ...prev, appsLoading: false, appsError: "" }));
    } catch {
      setListState((prev) => ({
        ...prev,
        appsLoading: false,
        appsError: "Network error while loading applications.",
      }));
    }
  }, [appFilters]);

  const loadOpportunities = useCallback(async () => {
    const res = await fetch("/api/admin/opportunities", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setOpportunities(data.opportunities || []);
    }
  }, []);

  const loadEnquiries = useCallback(async () => {
    setListState((prev) => ({ ...prev, enqLoading: true, enqError: "" }));
    try {
      const params = new URLSearchParams();
      if (enqFilter.search) params.set("search", enqFilter.search);
      if (enqFilter.status) params.set("status", enqFilter.status);
      const res = await fetch(`/api/admin/enquiries?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setListState((prev) => ({
          ...prev,
          enqLoading: false,
          enqError: data.error || "Unable to load project enquiries.",
        }));
        return;
      }
      const data = await res.json();
      setEnquiries(data.enquiries || []);
      setListState((prev) => ({ ...prev, enqLoading: false, enqError: "" }));
    } catch {
      setListState((prev) => ({
        ...prev,
        enqLoading: false,
        enqError: "Network error while loading enquiries.",
      }));
    }
  }, [enqFilter]);

  const loadSettings = useCallback(async () => {
    const res = await fetch("/api/admin/settings", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setSettings(data.settings || null);
    }
  }, []);

  useEffect(() => {
    if (!authState.authenticated) return;
    loadOverview();
    loadOpportunities();
    loadSettings();
  }, [authState.authenticated, loadOverview, loadOpportunities, loadSettings]);

  useEffect(() => {
    if (authState.authenticated && activeTab === "applications") {
      loadApplications();
    }
  }, [authState.authenticated, activeTab, loadApplications]);

  useEffect(() => {
    if (authState.authenticated && activeTab === "enquiries") {
      loadEnquiries();
    }
  }, [authState.authenticated, activeTab, loadEnquiries]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setLoginBusy(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: loginUsername, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Sign-in failed.");
        return;
      }
      setLoginPassword("");
      await checkSession();
    } catch {
      setLoginError("Network error during sign-in.");
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    setAuthState((prev) => ({ ...prev, authenticated: false, user: null }));
    setActiveApp(null);
    setActiveEnq(null);
  };

  /* ==================== APPLICATION ACTIONS ==================== */
  const openApplication = async (app) => {
    setActiveApp(app);
    setAppNotesDraft(app.notes || "");
    setAppStatusNote("");
  };

  const updateApplication = async (id, payload) => {
    const res = await fetch(`/api/admin/applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not update application.", true);
      return;
    }
    setActiveApp(data.application);
    setAppStatusNote("");
    showToast("Application updated.");
    loadApplications();
    loadOverview();
  };

  const deleteApplication = async (app) => {
    if (!window.confirm(`Permanently delete ${app.fullName}'s application and resume?`)) {
      return;
    }
    const res = await fetch(`/api/admin/applications/${app.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      showToast("Could not delete application.", true);
      return;
    }
    setActiveApp(null);
    showToast("Application deleted.");
    loadApplications();
    loadOverview();
  };

  const handleBulkUpdate = async (payload) => {
    if (selectedIds.length === 0) return;
    const res = await fetch("/api/admin/applications/bulk", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: selectedIds, ...payload }),
    });
    if (!res.ok) {
      showToast("Bulk update failed.", true);
      return;
    }
    showToast(`Updated ${selectedIds.length} application(s).`);
    loadApplications();
    loadOverview();
  };

  const exportCsv = () => {
    const params = new URLSearchParams();
    if (appFilters.position) params.set("position", appFilters.position);
    if (appFilters.status) params.set("status", appFilters.status);
    if (appFilters.archived === "true") params.set("archived", "true");
    window.location.href = `/api/admin/applications/export?${params.toString()}`;
  };

  /* ==================== OPPORTUNITY ACTIONS ==================== */
  const saveOpportunity = async (e) => {
    e.preventDefault();
    if (!editingOpp) return;
    const isNew = !editingOpp._existing;
    const url = isNew
      ? "/api/admin/opportunities"
      : `/api/admin/opportunities/${editingOpp.id}`;
    const res = await fetch(url, {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingOpp),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not save opportunity.", true);
      return;
    }
    setEditingOpp(null);
    showToast(isNew ? "Opportunity added." : "Opportunity updated.");
    loadOpportunities();
    loadOverview();
  };

  const toggleOpportunityField = async (opp, field) => {
    const res = await fetch(`/api/admin/opportunities/${opp.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: !opp[field] }),
    });
    if (res.ok) {
      showToast("Opportunity updated.");
      loadOpportunities();
      loadOverview();
    }
  };

  const deleteOpportunity = async (opp) => {
    if (!window.confirm(`Delete opportunity "${opp.title}"?`)) return;
    const res = await fetch(`/api/admin/opportunities/${opp.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("Opportunity deleted.");
      loadOpportunities();
      loadOverview();
    }
  };

  /* ==================== ENQUIRY ACTIONS ==================== */
  const updateEnquiry = async (id, payload) => {
    const res = await fetch(`/api/admin/enquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not update enquiry.", true);
      return;
    }
    setActiveEnq(data.enquiry);
    showToast("Enquiry updated.");
    loadEnquiries();
    loadOverview();
  };

  const deleteEnquiry = async (enq) => {
    if (!window.confirm(`Delete enquiry from ${enq.name}?`)) return;
    const res = await fetch(`/api/admin/enquiries/${enq.id}`, { method: "DELETE" });
    if (res.ok) {
      setActiveEnq(null);
      showToast("Enquiry deleted.");
      loadEnquiries();
      loadOverview();
    }
  };

  /* ==================== SETTINGS PATCH ==================== */
  const saveSettingsPatch = async (patch) => {
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not save changes.", true);
        return;
      }
      setSettings(data.settings);
      showToast("Changes saved and published.");
    } finally {
      setSavingSettings(false);
    }
  };

  /* ==================== RENDER: LOADING / AUTH ==================== */
  if (authState.loading) {
    return (
      <div className="admin-auth-screen">
        <p style={{ color: "#8a8f99", fontSize: 13 }}>Loading dashboard…</p>
      </div>
    );
  }

  if (!authState.authenticated) {
    return (
      <div className="admin-auth-screen">
        <div className="admin-auth-card">
          <p className="admin-auth-card__brand">
            FEBIVERSE<span>.</span>
          </p>
          <p className="admin-auth-card__sub">Studio Administration Console</p>

          {!authState.configured && (
            <div className="admin-setup-notice">
              <strong>Initial Setup Required</strong>
              <p style={{ margin: "6px 0 0" }}>
                Add <code>ADMIN_USERNAME</code>, <code>ADMIN_PASSWORD_HASH</code> (or{" "}
                <code>ADMIN_PASSWORD</code>), and <code>ADMIN_SESSION_SECRET</code> to
                your server environment (<code>.env.local</code>) and restart the server.
              </p>
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: "grid", gap: 14 }}>
            <div className="admin-field">
              <label htmlFor="admin-username">Username</label>
              <input
                id="admin-username"
                className="admin-input"
                type="text"
                autoComplete="username"
                placeholder="Enter administrator username"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                required
              />
            </div>
            <div className="admin-field">
              <label htmlFor="admin-password">Password</label>
              <input
                id="admin-password"
                className="admin-input"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
            </div>
            {loginError && (
              <p style={{ margin: 0, color: "#f0b4bc", fontSize: 12.5 }}>{loginError}</p>
            )}
            <button
              type="submit"
              className="admin-btn admin-btn--primary"
              disabled={loginBusy}
              style={{ width: "100%", padding: "12px 16px", marginTop: 4 }}
            >
              {loginBusy ? "Signing in…" : "Sign In to Console"}
            </button>
          </form>

          <p style={{ margin: "22px 0 0", textAlign: "center", fontSize: 12, color: "#737882" }}>
            <a href="/" style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>
              Return to public website
            </a>
          </p>
        </div>
      </div>
    );
  }

  const currentTabTitle =
    NAV_ITEMS.find((i) => i.id === activeTab)?.label || "Overview";

  return (
    <div className={`admin-shell ${collapsed ? "is-collapsed" : ""}`}>
      {/* Mobile Sidebar Backdrop */}
      <div
        className={`admin-sidebar-backdrop ${mobileOpen ? "is-open" : ""}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      {/* Sidebar */}
      <aside className={`admin-sidebar ${mobileOpen ? "is-mobile-open" : ""}`}>
        <div className="admin-sidebar__top">
          <a href="/" className="admin-sidebar__brand">
            <span className="admin-sidebar__brand-text">
              FEBIVERSE<span>.</span>
            </span>
          </a>
          <button
            type="button"
            className="admin-collapse-btn"
            aria-label="Toggle sidebar"
            onClick={() => setCollapsed((c) => !c)}
          >
            {collapsed ? "→" : "←"}
          </button>
        </div>

        <nav className="admin-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`admin-nav-btn ${activeTab === item.id ? "is-active" : ""}`}
              onClick={() => {
                setActiveTab(item.id);
                setMobileOpen(false);
              }}
            >
              <NavIcon type={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="admin-sidebar__footer">
          <button type="button" className="admin-nav-btn" onClick={handleLogout}>
            <NavIcon type="logout" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar__left">
            <button
              type="button"
              className="admin-mobile-menu"
              onClick={() => setMobileOpen((o) => !o)}
            >
              Menu
            </button>
            <h1>{currentTabTitle}</h1>
          </div>
          <div className="admin-topbar__right">
            <a href="/" target="_blank" rel="noopener noreferrer" className="admin-btn">
              View Site ↗
            </a>
            <span className="admin-user-pill">{authState.user?.username}</span>
          </div>
        </header>

        <div className="admin-content">
          {/* ==================== OVERVIEW ==================== */}
          {activeTab === "overview" && (
            <>
              <div className="admin-kpi-grid">
                <div className="admin-kpi">
                  <span>Total Applications</span>
                  <strong>{overview?.kpis?.totalApplications ?? 0}</strong>
                </div>
                <div className="admin-kpi">
                  <span>New Applications</span>
                  <strong>{overview?.kpis?.newApplications ?? 0}</strong>
                </div>
                <div className="admin-kpi">
                  <span>Under Review</span>
                  <strong>{overview?.kpis?.reviewingApplications ?? 0}</strong>
                </div>
                <div className="admin-kpi">
                  <span>Shortlisted</span>
                  <strong>{overview?.kpis?.shortlistedApplications ?? 0}</strong>
                </div>
                <div className="admin-kpi">
                  <span>Active Opportunities</span>
                  <strong>{overview?.kpis?.activeOpportunities ?? 0}</strong>
                </div>
                <div className="admin-kpi">
                  <span>Project Enquiries</span>
                  <strong>{overview?.kpis?.totalEnquiries ?? 0}</strong>
                </div>
              </div>

              <div className="admin-grid-2">
                <section className="admin-panel">
                  <div className="admin-panel__head">
                    <h2>Applications Over Time (Last 14 Days)</h2>
                  </div>
                  <ApplicationsOverTimeChart data={overview?.applicationsOverTime || []} />
                </section>

                <section className="admin-panel">
                  <div className="admin-panel__head">
                    <h2>Applications by Position</h2>
                  </div>
                  <HorizontalDistribution
                    items={overview?.applicationsByPosition || []}
                    labelKey="position"
                    emptyText="No applications received yet."
                  />
                </section>
              </div>

              <div className="admin-grid-2">
                <section className="admin-panel">
                  <div className="admin-panel__head">
                    <h2>Status Distribution</h2>
                  </div>
                  <HorizontalDistribution
                    items={overview?.statusDistribution || []}
                    labelKey="status"
                  />
                </section>

                <section className="admin-panel">
                  <div className="admin-panel__head">
                    <h2>Recent Activity</h2>
                  </div>
                  {(overview?.activity || []).length === 0 ? (
                    <p className="admin-empty">No recent activity logged yet.</p>
                  ) : (
                    <ul className="activity-list">
                      {(overview?.activity || []).slice(0, 6).map((act) => (
                        <li key={act.id}>
                          <div>
                            <strong style={{ color: "#f5f6f8" }}>{act.title}</strong>
                            <small>{act.detail}</small>
                          </div>
                          <time>{formatDateTime(act.createdAt)}</time>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </>
          )}

          {/* ==================== APPLICATIONS ==================== */}
          {activeTab === "applications" && (
            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2>Career Applications ({applications.length})</h2>
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="admin-btn" onClick={exportCsv}>
                    Export CSV
                  </button>
                  <button type="button" className="admin-btn" onClick={loadApplications}>
                    Refresh
                  </button>
                </div>
              </div>

              <div className="admin-toolbar">
                <input
                  className="admin-input admin-input--search"
                  placeholder="Search name, email, skills, location…"
                  value={appFilters.search}
                  onChange={(e) => setAppFilters((p) => ({ ...p, search: e.target.value }))}
                />
                <select
                  className="admin-select"
                  value={appFilters.position}
                  onChange={(e) => setAppFilters((p) => ({ ...p, position: e.target.value }))}
                >
                  <option value="">All Positions</option>
                  {opportunities.map((o) => (
                    <option key={o.id} value={o.id}>{o.title}</option>
                  ))}
                </select>
                <select
                  className="admin-select"
                  value={appFilters.status}
                  onChange={(e) => setAppFilters((p) => ({ ...p, status: e.target.value }))}
                >
                  <option value="">All Statuses</option>
                  {APP_STATUSES.map((s) => (
                    <option key={s} value={s}>{s.toUpperCase()}</option>
                  ))}
                </select>
                <input
                  type="date"
                  className="admin-input"
                  value={appFilters.from}
                  onChange={(e) => setAppFilters((p) => ({ ...p, from: e.target.value }))}
                  title="From date"
                />
                <input
                  type="date"
                  className="admin-input"
                  value={appFilters.to}
                  onChange={(e) => setAppFilters((p) => ({ ...p, to: e.target.value }))}
                  title="To date"
                />
                <select
                  className="admin-select"
                  value={appFilters.sort}
                  onChange={(e) => setAppFilters((p) => ({ ...p, sort: e.target.value }))}
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                </select>
                <select
                  className="admin-select"
                  value={appFilters.archived}
                  onChange={(e) => setAppFilters((p) => ({ ...p, archived: e.target.value }))}
                >
                  <option value="false">Active</option>
                  <option value="true">Archived</option>
                  <option value="all">All</option>
                </select>
              </div>

              {selectedIds.length > 0 && (
                <div className="admin-bulk-bar">
                  <strong>{selectedIds.length} selected</strong>
                  <select
                    className="admin-select"
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        handleBulkUpdate({ status: e.target.value });
                        e.target.value = "";
                      }
                    }}
                  >
                    <option value="">Set status…</option>
                    {APP_STATUSES.map((s) => (
                      <option key={s} value={s}>{s.toUpperCase()}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() => handleBulkUpdate({ archived: true })}
                  >
                    Archive Selected
                  </button>
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() => handleBulkUpdate({ archived: false })}
                  >
                    Restore Selected
                  </button>
                </div>
              )}

              {listState.appsError && (
                <div className="admin-banner admin-banner--error">{listState.appsError}</div>
              )}

              {listState.appsLoading ? (
                <p className="admin-empty">Loading applications…</p>
              ) : applications.length === 0 ? (
                <p className="admin-empty">No matching applications found.</p>
              ) : (
                <>
                  {/* Mobile Cards */}
                  <div className="admin-card-list">
                    {applications.map((app) => (
                      <article className="admin-submission-card" key={`card-${app.id}`}>
                        <div className="admin-submission-card__top">
                          <div className="admin-submission-card__title">
                            <input
                              type="checkbox"
                              aria-label={`Select ${app.fullName}`}
                              checked={selectedIds.includes(app.id)}
                              onChange={(e) =>
                                setSelectedIds((prev) =>
                                  e.target.checked
                                    ? [...prev, app.id]
                                    : prev.filter((id) => id !== app.id)
                                )
                              }
                            />
                            <div>
                              <strong>{app.fullName}</strong>
                              <small>{app.positionTitle} · {app.id}</small>
                            </div>
                          </div>
                          <span className={`admin-badge admin-badge--${app.status}`}>
                            {app.status}
                          </span>
                        </div>
                        <div className="admin-submission-card__meta">
                          <span>{app.email}</span>
                          {app.phone && <span>{app.phone}</span>}
                        </div>
                        <div className="admin-submission-card__actions">
                          <time>{formatDate(app.submittedAt)}</time>
                          <div style={{ display: "flex", gap: 8 }}>
                            {app.resume && (
                              <a
                                href={`/api/applications/${app.id}/resume`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="admin-btn"
                              >
                                PDF
                              </a>
                            )}
                            <button
                              type="button"
                              className="admin-btn admin-btn--primary"
                              onClick={() => openApplication(app)}
                            >
                              View
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>
                            <input
                              type="checkbox"
                              checked={selectedIds.length === applications.length && applications.length > 0}
                              onChange={(e) =>
                                setSelectedIds(
                                  e.target.checked ? applications.map((a) => a.id) : []
                                )
                              }
                            />
                          </th>
                          <th>Applicant</th>
                          <th>Position</th>
                          <th>Email</th>
                          <th>Phone</th>
                          <th>Status</th>
                          <th>Submitted</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {applications.map((app) => (
                          <tr key={app.id}>
                            <td>
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(app.id)}
                                onChange={(e) =>
                                  setSelectedIds((prev) =>
                                    e.target.checked
                                      ? [...prev, app.id]
                                      : prev.filter((id) => id !== app.id)
                                  )
                                }
                              />
                            </td>
                            <td>
                              <strong style={{ color: "#f5f6f8" }}>{app.fullName}</strong>
                              <div style={{ fontSize: 11, color: "#8a8f99" }}>{app.id}</div>
                            </td>
                            <td>{app.positionTitle}</td>
                            <td>{app.email}</td>
                            <td>{app.phone}</td>
                            <td>
                              <span className={`admin-badge admin-badge--${app.status}`}>
                                {app.status}
                              </span>
                            </td>
                            <td>{formatDate(app.submittedAt)}</td>
                            <td>
                              <button
                                type="button"
                                className="admin-btn"
                                onClick={() => openApplication(app)}
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          )}

          {/* ==================== OPPORTUNITIES ==================== */}
          {activeTab === "opportunities" && (
            <>
              <div className="admin-panel__head" style={{ marginBottom: 16 }}>
                <h2 style={{ margin: 0, fontSize: 18 }}>Manage Opportunities</h2>
                <button
                  type="button"
                  className="admin-btn admin-btn--primary"
                  onClick={() =>
                    setEditingOpp({
                      _existing: false,
                      title: "",
                      description: "",
                      responsibilities: "",
                      skills: "",
                      focus: "",
                      openings: 1,
                      deadline: "",
                      published: true,
                      acceptingApplications: true,
                      filled: false,
                    })
                  }
                >
                  + Add Opportunity
                </button>
              </div>

              {opportunities.map((opp) => (
                <div className="admin-panel" key={opp.id}>
                  <div className="admin-panel__head">
                    <div>
                      <span style={{ color: "#8a8f99", fontSize: 11, marginRight: 10 }}>
                        #{opp.number}
                      </span>
                      <strong style={{ fontSize: 16 }}>{opp.title}</strong>
                      <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                        <span className={`admin-badge ${opp.published ? "admin-badge--active" : ""}`}>
                          {opp.published ? "Published" : "Unpublished"}
                        </span>
                        <span className="admin-badge">
                          {opp.filled
                            ? "Filled"
                            : opp.acceptingApplications
                            ? "Accepting"
                            : "Closed"}
                        </span>
                        <span className="admin-badge">{opp.openings} Opening(s)</span>
                        {opp.deadline && <span className="admin-badge">Due {opp.deadline}</span>}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="admin-btn"
                        onClick={() => toggleOpportunityField(opp, "published")}
                      >
                        {opp.published ? "Unpublish" : "Publish"}
                      </button>
                      <button
                        type="button"
                        className="admin-btn"
                        onClick={() => toggleOpportunityField(opp, "filled")}
                      >
                        {opp.filled ? "Reopen" : "Mark Filled"}
                      </button>
                      <button
                        type="button"
                        className="admin-btn"
                        onClick={() => setEditingOpp({ ...opp, _existing: true })}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn--danger"
                        onClick={() => deleteOpportunity(opp)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <p style={{ margin: "0 0 8px", color: "#c9cdd4", fontSize: 13.5 }}>
                    {opp.description}
                  </p>
                  {opp.skills && (
                    <p style={{ margin: 0, color: "#8a8f99", fontSize: 12 }}>
                      Skills: {opp.skills}
                    </p>
                  )}
                </div>
              ))}
            </>
          )}

          {/* ==================== PROJECT ENQUIRIES ==================== */}
          {activeTab === "enquiries" && (
            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2>Project Enquiries ({enquiries.length})</h2>
                <button type="button" className="admin-btn" onClick={loadEnquiries}>
                  Refresh
                </button>
              </div>
              <div className="admin-toolbar">
                <input
                  className="admin-input admin-input--search"
                  placeholder="Search client, email, service, message…"
                  value={enqFilter.search}
                  onChange={(e) => setEnqFilter((p) => ({ ...p, search: e.target.value }))}
                />
                <select
                  className="admin-select"
                  value={enqFilter.status}
                  onChange={(e) => setEnqFilter((p) => ({ ...p, status: e.target.value }))}
                >
                  <option value="">All Statuses</option>
                  {ENQ_STATUSES.map((s) => (
                    <option key={s} value={s}>{s.toUpperCase()}</option>
                  ))}
                </select>
              </div>

              {listState.enqError && (
                <div className="admin-banner admin-banner--error">{listState.enqError}</div>
              )}

              {listState.enqLoading ? (
                <p className="admin-empty">Loading project enquiries…</p>
              ) : enquiries.length === 0 ? (
                <p className="admin-empty">No project enquiries yet.</p>
              ) : (
                <>
                  {/* Mobile Cards */}
                  <div className="admin-card-list">
                    {enquiries.map((enq) => (
                      <article className="admin-submission-card" key={`card-${enq.id}`}>
                        <div className="admin-submission-card__top">
                          <div className="admin-submission-card__title">
                            <div>
                              <strong>{enq.name}</strong>
                              <small>
                                {enq.service || "General Enquiry"}
                                {enq.company ? ` · ${enq.company}` : ""}
                              </small>
                            </div>
                          </div>
                          <span className={`admin-badge admin-badge--${enq.status}`}>
                            {enq.status}
                          </span>
                        </div>
                        <div className="admin-submission-card__meta">
                          <span>{enq.email}</span>
                          {enq.phone && <span>{enq.phone}</span>}
                        </div>
                        <div className="admin-submission-card__actions">
                          <time>{formatDate(enq.submittedAt)}</time>
                          <button
                            type="button"
                            className="admin-btn admin-btn--primary"
                            onClick={() => {
                              setActiveEnq(enq);
                              setEnqNotesDraft(enq.notes || "");
                            }}
                          >
                            View
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Client</th>
                          <th>Email</th>
                          <th>Service</th>
                          <th>Status</th>
                          <th>Date</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {enquiries.map((enq) => (
                          <tr key={enq.id}>
                            <td>
                              <strong style={{ color: "#f5f6f8" }}>{enq.name}</strong>
                              {enq.company && (
                                <div style={{ fontSize: 11, color: "#8a8f99" }}>{enq.company}</div>
                              )}
                            </td>
                            <td>{enq.email}</td>
                            <td>{enq.service || "General"}</td>
                            <td>
                              <span className={`admin-badge admin-badge--${enq.status}`}>
                                {enq.status}
                              </span>
                            </td>
                            <td>{formatDate(enq.submittedAt)}</td>
                            <td>
                              <button
                                type="button"
                                className="admin-btn"
                                onClick={() => {
                                  setActiveEnq(enq);
                                  setEnqNotesDraft(enq.notes || "");
                                }}
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          )}

          {/* ==================== WEBSITE CONTENT ==================== */}
          {/* ==================== CLIENT REVIEWS ==================== */}
          {activeTab === "reviews" && (
            <AdminReviewsPanel
              onNotify={(message, type) => showToast(message, type === "error")}
            />
          )}

          {activeTab === "content" && settings && (
            <section className="admin-panel">
              <div className="admin-tabs">
                {["general", "hero", "services", "founder", "grow", "support", "collaborate", "footer"].map(
                  (tab) => (
                    <button
                      key={tab}
                      type="button"
                      className={`admin-tab ${contentSubTab === tab ? "is-active" : ""}`}
                      onClick={() => setContentSubTab(tab)}
                    >
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                  )
                )}
              </div>

              {contentSubTab === "general" && (
                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>Website Name</label>
                    <input
                      className="admin-input"
                      value={settings.general.websiteName}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          general: { ...s.general, websiteName: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Contact Email</label>
                    <input
                      className="admin-input"
                      value={settings.general.contactEmail}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          general: { ...s.general, contactEmail: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <label>Website Description</label>
                    <textarea
                      className="admin-textarea"
                      rows={3}
                      value={settings.general.websiteDescription}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          general: { ...s.general, websiteDescription: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>LinkedIn URL</label>
                    <input
                      className="admin-input"
                      value={settings.general.socialLinks?.linkedin || ""}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          general: {
                            ...s.general,
                            socialLinks: { ...s.general.socialLinks, linkedin: e.target.value },
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Instagram URL</label>
                    <input
                      className="admin-input"
                      value={settings.general.socialLinks?.instagram || ""}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          general: {
                            ...s.general,
                            socialLinks: { ...s.general.socialLinks, instagram: e.target.value },
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>GitHub URL</label>
                    <input
                      className="admin-input"
                      value={settings.general.socialLinks?.github || ""}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          general: {
                            ...s.general,
                            socialLinks: { ...s.general.socialLinks, github: e.target.value },
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Footer Ethos Text</label>
                    <input
                      className="admin-input"
                      value={settings.general.footerText}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          general: { ...s.general, footerText: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <button
                      type="button"
                      className="admin-btn admin-btn--primary"
                      disabled={savingSettings}
                      onClick={() => saveSettingsPatch({ general: settings.general })}
                    >
                      {savingSettings ? "Saving…" : "Save General Settings"}
                    </button>
                  </div>
                </div>
              )}

              {contentSubTab === "hero" && (
                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>Main Heading</label>
                    <input
                      className="admin-input"
                      value={settings.hero.heading}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, hero: { ...s.hero, heading: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Founder Identification</label>
                    <input
                      className="admin-input"
                      value={settings.hero.founderTag}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, hero: { ...s.hero, founderTag: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Headline Start</label>
                    <input
                      className="admin-input"
                      value={settings.hero.headline}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, hero: { ...s.hero, headline: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Headline Highlight</label>
                    <input
                      className="admin-input"
                      value={settings.hero.headlineHighlight}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, hero: { ...s.hero, headlineHighlight: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <label>Description</label>
                    <textarea
                      className="admin-textarea"
                      rows={3}
                      value={settings.hero.description}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, hero: { ...s.hero, description: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Primary CTA Text</label>
                    <input
                      className="admin-input"
                      value={settings.hero.primaryCtaText}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, hero: { ...s.hero, primaryCtaText: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Primary CTA Destination</label>
                    <input
                      className="admin-input"
                      value={settings.hero.primaryCtaHref}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, hero: { ...s.hero, primaryCtaHref: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <button
                      type="button"
                      className="admin-btn admin-btn--primary"
                      disabled={savingSettings}
                      onClick={() => saveSettingsPatch({ hero: settings.hero })}
                    >
                      {savingSettings ? "Saving…" : "Save Hero Section"}
                    </button>
                  </div>
                </div>
              )}

              {contentSubTab === "services" && (
                <div>
                  {(settings.services || []).map((svc, idx) => (
                    <div className="admin-service-row" key={svc.id || idx}>
                      <div className="admin-form-grid">
                        <div className="admin-field">
                          <label>Title</label>
                          <input
                            className="admin-input"
                            value={svc.title}
                            onChange={(e) => {
                              const next = [...settings.services];
                              next[idx] = { ...svc, title: e.target.value };
                              setSettings((s) => ({ ...s, services: next }));
                            }}
                          />
                        </div>
                        <div className="admin-field">
                          <label>Icon</label>
                          <select
                            className="admin-select"
                            value={svc.icon || "code"}
                            onChange={(e) => {
                              const next = [...settings.services];
                              next[idx] = { ...svc, icon: e.target.value };
                              setSettings((s) => ({ ...s, services: next }));
                            }}
                          >
                            <option value="code">Code</option>
                            <option value="app">App</option>
                            <option value="layout">Layout / Design</option>
                            <option value="play">Video / Content</option>
                            <option value="brand">Branding</option>
                          </select>
                        </div>
                        <div className="admin-field admin-field--full">
                          <label>Description</label>
                          <input
                            className="admin-input"
                            value={svc.text}
                            onChange={(e) => {
                              const next = [...settings.services];
                              next[idx] = { ...svc, text: e.target.value };
                              setSettings((s) => ({ ...s, services: next }));
                            }}
                          />
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                        <label style={{ fontSize: 12, color: "#c9cdd4", display: "flex", gap: 6, alignItems: "center" }}>
                          <input
                            type="checkbox"
                            checked={svc.enabled !== false}
                            onChange={(e) => {
                              const next = [...settings.services];
                              next[idx] = { ...svc, enabled: e.target.checked };
                              setSettings((s) => ({ ...s, services: next }));
                            }}
                          />
                          Enabled
                        </label>
                        {idx > 0 && (
                          <button
                            type="button"
                            className="admin-btn"
                            onClick={() => {
                              const next = [...settings.services];
                              [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                              setSettings((s) => ({ ...s, services: next }));
                            }}
                          >
                            ↑ Move Up
                          </button>
                        )}
                        {idx < settings.services.length - 1 && (
                          <button
                            type="button"
                            className="admin-btn"
                            onClick={() => {
                              const next = [...settings.services];
                              [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                              setSettings((s) => ({ ...s, services: next }));
                            }}
                          >
                            ↓ Move Down
                          </button>
                        )}
                        <button
                          type="button"
                          className="admin-btn admin-btn--danger"
                          onClick={() => {
                            const next = settings.services.filter((_, i) => i !== idx);
                            setSettings((s) => ({ ...s, services: next }));
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                  <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                    <button
                      type="button"
                      className="admin-btn"
                      onClick={() =>
                        setSettings((s) => ({
                          ...s,
                          services: [
                            ...s.services,
                            {
                              id: `service-${Date.now()}`,
                              title: "New Service",
                              text: "Short service description.",
                              icon: "code",
                              enabled: true,
                            },
                          ],
                        }))
                      }
                    >
                      + Add Service
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--primary"
                      disabled={savingSettings}
                      onClick={() => saveSettingsPatch({ services: settings.services })}
                    >
                      {savingSettings ? "Saving…" : "Save Services"}
                    </button>
                  </div>
                </div>
              )}

              {contentSubTab === "founder" && (
                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>Founder Name</label>
                    <input
                      className="admin-input"
                      value={settings.founder.name}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, founder: { ...s.founder, name: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Read More Link</label>
                    <input
                      className="admin-input"
                      value={settings.founder.readMoreHref}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, founder: { ...s.founder, readMoreHref: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <label>Introduction Quote 1</label>
                    <textarea
                      className="admin-textarea"
                      rows={2}
                      value={settings.founder.quote1}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, founder: { ...s.founder, quote1: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <label>Introduction Quote 2</label>
                    <textarea
                      className="admin-textarea"
                      rows={2}
                      value={settings.founder.quote2}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, founder: { ...s.founder, quote2: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <button
                      type="button"
                      className="admin-btn admin-btn--primary"
                      disabled={savingSettings}
                      onClick={() => saveSettingsPatch({ founder: settings.founder })}
                    >
                      {savingSettings ? "Saving…" : "Save Founder Section"}
                    </button>
                  </div>
                </div>
              )}

              {contentSubTab === "grow" && (
                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>Heading</label>
                    <input
                      className="admin-input"
                      value={settings.grow.heading}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, grow: { ...s.grow, heading: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>CTA Button Text</label>
                    <input
                      className="admin-input"
                      value={settings.grow.ctaText}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, grow: { ...s.grow, ctaText: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <label>Description</label>
                    <textarea
                      className="admin-textarea"
                      rows={3}
                      value={settings.grow.description}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, grow: { ...s.grow, description: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <div className="admin-toggle-row">
                      <span>Show Grow with Febiverse section on landing page</span>
                      <input
                        type="checkbox"
                        checked={settings.grow.visible !== false}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, grow: { ...s.grow, visible: e.target.checked } }))
                        }
                      />
                    </div>
                  </div>
                  <div className="admin-field admin-field--full">
                    <button
                      type="button"
                      className="admin-btn admin-btn--primary"
                      disabled={savingSettings}
                      onClick={() => saveSettingsPatch({ grow: settings.grow })}
                    >
                      {savingSettings ? "Saving…" : "Save Grow Section"}
                    </button>
                  </div>
                </div>
              )}

              {contentSubTab === "support" && (
                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>Heading</label>
                    <input
                      className="admin-input"
                      value={settings.support.heading}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, support: { ...s.support, heading: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Razorpay Support URL</label>
                    <input
                      className="admin-input"
                      value={settings.support.razorpayUrl}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, support: { ...s.support, razorpayUrl: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <label>Description</label>
                    <textarea
                      className="admin-textarea"
                      rows={3}
                      value={settings.support.description}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, support: { ...s.support, description: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <button
                      type="button"
                      className="admin-btn admin-btn--primary"
                      disabled={savingSettings}
                      onClick={() => saveSettingsPatch({ support: settings.support })}
                    >
                      {savingSettings ? "Saving…" : "Save Support Section"}
                    </button>
                  </div>
                </div>
              )}

              {contentSubTab === "collaborate" && (
                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>Heading</label>
                    <input
                      className="admin-input"
                      value={settings.collaborate.heading}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, collaborate: { ...s.collaborate, heading: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Heading Highlight</label>
                    <input
                      className="admin-input"
                      value={settings.collaborate.headingHighlight}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          collaborate: { ...s.collaborate, headingHighlight: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <label>Description</label>
                    <textarea
                      className="admin-textarea"
                      rows={3}
                      value={settings.collaborate.description}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          collaborate: { ...s.collaborate, description: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <button
                      type="button"
                      className="admin-btn admin-btn--primary"
                      disabled={savingSettings}
                      onClick={() => saveSettingsPatch({ collaborate: settings.collaborate })}
                    >
                      {savingSettings ? "Saving…" : "Save Collaborate Section"}
                    </button>
                  </div>
                </div>
              )}

              {contentSubTab === "footer" && (
                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>Footer Email</label>
                    <input
                      className="admin-input"
                      value={settings.footer.email}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, footer: { ...s.footer, email: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Brand Description</label>
                    <input
                      className="admin-input"
                      value={settings.footer.brandDescription}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          footer: { ...s.footer, brandDescription: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <label>Footer Pillars (comma-separated)</label>
                    <input
                      className="admin-input"
                      value={(settings.footer.pillars || []).join(", ")}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          footer: {
                            ...s.footer,
                            pillars: e.target.value.split(",").map((x) => x.trim()),
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field admin-field--full">
                    <button
                      type="button"
                      className="admin-btn admin-btn--primary"
                      disabled={savingSettings}
                      onClick={() => saveSettingsPatch({ footer: settings.footer })}
                    >
                      {savingSettings ? "Saving…" : "Save Footer"}
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* ==================== APPEARANCE ==================== */}
          {activeTab === "appearance" && settings && (
            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2>Appearance Preferences</h2>
              </div>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label>Theme Mode</label>
                  <select
                    className="admin-select"
                    value={settings.appearance?.themeMode || "dark"}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        appearance: { ...s.appearance, themeMode: e.target.value },
                      }))
                    }
                  >
                    <option value="dark">Dark (Default Black &amp; Silver)</option>
                    <option value="light">Light (Monochrome Studio)</option>
                  </select>
                </div>

                <div className="admin-field">
                  <label>Background Tone</label>
                  <select
                    className="admin-select"
                    value={settings.appearance?.backgroundTone || "pure-black"}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        appearance: { ...s.appearance, backgroundTone: e.target.value },
                      }))
                    }
                  >
                    <option value="pure-black">Pure Black (#000000)</option>
                    <option value="obsidian">Obsidian (#050506)</option>
                    <option value="deep-charcoal">Deep Charcoal (#09090b)</option>
                  </select>
                </div>

                <div className="admin-field">
                  <label>Hero Animation Intensity</label>
                  <select
                    className="admin-select"
                    value={settings.appearance?.animationIntensity || "full"}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        appearance: { ...s.appearance, animationIntensity: e.target.value },
                      }))
                    }
                  >
                    <option value="full">Full (Interactive Chrome Canvas)</option>
                    <option value="subtle">Subtle (Calm Motion)</option>
                    <option value="reduced">Reduced (Static / Minimal)</option>
                  </select>
                </div>

                <div className="admin-field">
                  <label>Accent Color</label>
                  <input
                    className="admin-input"
                    type="color"
                    style={{ height: 42, padding: 4 }}
                    value={settings.appearance?.accentColor || "#f5f6f8"}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        appearance: { ...s.appearance, accentColor: e.target.value },
                      }))
                    }
                  />
                </div>

                <div className="admin-field admin-field--full">
                  <button
                    type="button"
                    className="admin-btn admin-btn--primary"
                    disabled={savingSettings}
                    onClick={() => saveSettingsPatch({ appearance: settings.appearance })}
                  >
                    {savingSettings ? "Saving…" : "Save Appearance"}
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* ==================== SETTINGS ==================== */}
          {activeTab === "settings" && (
            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2>Administrator &amp; System Status</h2>
              </div>
              <div className="admin-detail-grid">
                <div className="admin-detail-item">
                  <span>Signed In As</span>
                  <p>{authState.user?.name} ({authState.user?.username})</p>
                </div>
                <div className="admin-detail-item">
                  <span>Role</span>
                  <p>{authState.user?.role}</p>
                </div>
                <div className="admin-detail-item">
                  <span>Auth Configuration</span>
                  <p>{authState.configured ? "Active (Signed HttpOnly Session)" : "Incomplete"}</p>
                </div>
                <div className="admin-detail-item">
                  <span>Storage Backend</span>
                  <p>
                    {authState.system?.backend === "supabase"
                      ? "Supabase PostgreSQL + Private Resume Storage"
                      : "Local JSON Store Fallback (data/)"}
                  </p>
                </div>
                <div className="admin-detail-item">
                  <span>Email Notifications (Resend)</span>
                  <p>
                    {authState.system?.emailConfigured
                      ? `Active → ${authState.system?.notificationEmail}`
                      : "Not configured (add RESEND_API_KEY)"}
                  </p>
                </div>
              </div>

              <div className="admin-setup-notice">
                <strong>Deployment Status</strong>
                <p style={{ margin: "6px 0 0" }}>
                  {authState.system?.backend === "supabase"
                    ? "Connected to Supabase PostgreSQL via server-side service role key with Row Level Security enabled."
                    : "Running with the local JSON fallback because Supabase environment variables are not set yet. Add NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and RESEND_API_KEY in .env.local or Vercel Project Settings to switch on cloud persistence and live email alerts."}
                </p>
              </div>

              <button type="button" className="admin-btn admin-btn--danger" onClick={handleLogout}>
                Sign Out of Admin Console
              </button>
            </section>
          )}
        </div>
      </div>

      {/* ==================== APPLICATION DETAIL DRAWER ==================== */}
      {activeApp && (
        <div
          className="admin-drawer-backdrop"
          onClick={(e) => e.target === e.currentTarget && setActiveApp(null)}
        >
          <aside className="admin-drawer">
            <div className="admin-drawer__head">
              <div>
                <span className="admin-badge">{activeApp.id}</span>
                <h2>{activeApp.fullName}</h2>
                <p style={{ margin: 0, color: "#9ea4b0", fontSize: 13 }}>
                  {activeApp.positionTitle} · Applied {formatDateTime(activeApp.submittedAt)}
                </p>
              </div>
              <button type="button" className="admin-btn" onClick={() => setActiveApp(null)}>
                Close
              </button>
            </div>

            <div className="admin-detail-grid">
              <div className="admin-detail-item"><span>Email</span><p>{activeApp.email}</p></div>
              <div className="admin-detail-item"><span>Phone</span><p>{activeApp.phone}</p></div>
              <div className="admin-detail-item"><span>Location</span><p>{activeApp.location}</p></div>
              <div className="admin-detail-item"><span>Current Status</span><p>{activeApp.currentStatus}</p></div>
              <div className="admin-detail-item"><span>College / Institution</span><p>{activeApp.institution || "—"}</p></div>
              <div className="admin-detail-item"><span>Area of Interest</span><p>{activeApp.areaOfInterest}</p></div>
              <div className="admin-detail-item">
                <span>Portfolio</span>
                {activeApp.portfolioUrl ? (
                  <a href={activeApp.portfolioUrl} target="_blank" rel="noopener noreferrer">{activeApp.portfolioUrl}</a>
                ) : <p>—</p>}
              </div>
              <div className="admin-detail-item">
                <span>LinkedIn</span>
                {activeApp.linkedinUrl ? (
                  <a href={activeApp.linkedinUrl} target="_blank" rel="noopener noreferrer">{activeApp.linkedinUrl}</a>
                ) : <p>—</p>}
              </div>
              <div className="admin-detail-item">
                <span>GitHub</span>
                {activeApp.githubUrl ? (
                  <a href={activeApp.githubUrl} target="_blank" rel="noopener noreferrer">{activeApp.githubUrl}</a>
                ) : <p>—</p>}
              </div>
              <div className="admin-detail-item">
                <span>Last Reviewed</span>
                <p>{activeApp.lastReviewedAt ? formatDateTime(activeApp.lastReviewedAt) : "Not reviewed yet"}</p>
              </div>
            </div>

            <div className="admin-detail-item" style={{ marginBottom: 18 }}>
              <span>Skills</span>
              <p>{activeApp.skills}</p>
            </div>

            <div className="admin-detail-item" style={{ marginBottom: 20 }}>
              <span>Why They Want to Join Febiverse</span>
              <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.65 }}>{activeApp.motivation}</p>
            </div>

            {activeApp.resume && (
              <div style={{ display: "flex", gap: 10, marginBottom: 24, flexWrap: "wrap" }}>
                <a
                  href={`/api/applications/${activeApp.id}/resume`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="admin-btn admin-btn--primary"
                >
                  Open Resume PDF ({activeApp.resume.originalName})
                </a>
              </div>
            )}

            <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 20, marginBottom: 22 }}>
              <div className="admin-field" style={{ marginBottom: 12 }}>
                <label>Application Status</label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <select
                    className="admin-select"
                    value={activeApp.status}
                    onChange={(e) =>
                      updateApplication(activeApp.id, {
                        status: e.target.value,
                        statusNote: appStatusNote,
                      })
                    }
                  >
                    {APP_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {applicationStatusMeta[s]?.label || s.toUpperCase()}
                      </option>
                    ))}
                  </select>
                  <input
                    className="admin-input"
                    style={{ flex: 1, minWidth: 160 }}
                    placeholder="Optional note for status timeline…"
                    value={appStatusNote}
                    onChange={(e) => setAppStatusNote(e.target.value)}
                  />
                </div>
              </div>

              <div className="admin-field">
                <label>Internal Notes (Private — never visible to applicant)</label>
                <textarea
                  className="admin-textarea"
                  rows={4}
                  value={appNotesDraft}
                  onChange={(e) => setAppNotesDraft(e.target.value)}
                />
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="admin-btn admin-btn--primary"
                  onClick={() => updateApplication(activeApp.id, { notes: appNotesDraft })}
                >
                  Save Internal Notes
                </button>
                <button
                  type="button"
                  className="admin-btn"
                  onClick={() =>
                    updateApplication(activeApp.id, { archived: !activeApp.archived })
                  }
                >
                  {activeApp.archived ? "Restore Application" : "Archive"}
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn--danger"
                  onClick={() => deleteApplication(activeApp)}
                >
                  Delete
                </button>
              </div>
            </div>

            <div>
              <p style={{ color: "#8a8f99", fontSize: 10.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase" }}>
                Status Timeline
              </p>
              <ul className="admin-timeline">
                {(activeApp.statusHistory || []).map((entry, idx) => (
                  <li key={`${entry.changedAt}-${idx}`}>
                    <strong>
                      {applicationStatusMeta[entry.status]?.label || String(entry.status || "").toUpperCase()}
                    </strong>{" "}
                    — {entry.note}
                    <time>
                      {formatDateTime(entry.changedAt)} · {entry.changedBy}
                    </time>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      )}

      {/* ==================== ENQUIRY DETAIL DRAWER ==================== */}
      {activeEnq && (
        <div
          className="admin-drawer-backdrop"
          onClick={(e) => e.target === e.currentTarget && setActiveEnq(null)}
        >
          <aside className="admin-drawer">
            <div className="admin-drawer__head">
              <div>
                <span className="admin-badge">{activeEnq.id}</span>
                <h2>{activeEnq.name}</h2>
                <p style={{ margin: 0, color: "#9ea4b0", fontSize: 13 }}>
                  {activeEnq.email} · {formatDateTime(activeEnq.submittedAt)}
                </p>
              </div>
              <button type="button" className="admin-btn" onClick={() => setActiveEnq(null)}>
                Close
              </button>
            </div>
            <div className="admin-detail-grid">
              <div className="admin-detail-item"><span>Service</span><p>{activeEnq.service || "General"}</p></div>
              <div className="admin-detail-item"><span>Company</span><p>{activeEnq.company || "—"}</p></div>
            </div>
            <div className="admin-detail-item" style={{ marginBottom: 22 }}>
              <span>Project Description</span>
              <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.65 }}>{activeEnq.message}</p>
            </div>
            <div className="admin-field" style={{ marginBottom: 14 }}>
              <label>Enquiry Status</label>
              <select
                className="admin-select"
                value={activeEnq.status}
                onChange={(e) => updateEnquiry(activeEnq.id, { status: e.target.value })}
              >
                {ENQ_STATUSES.map((s) => (
                  <option key={s} value={s}>{s.toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="admin-field" style={{ marginBottom: 14 }}>
              <label>Internal Notes</label>
              <textarea
                className="admin-textarea"
                rows={4}
                value={enqNotesDraft}
                onChange={(e) => setEnqNotesDraft(e.target.value)}
              />
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                className="admin-btn admin-btn--primary"
                onClick={() => updateEnquiry(activeEnq.id, { notes: enqNotesDraft })}
              >
                Save Notes
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--danger"
                onClick={() => deleteEnquiry(activeEnq)}
              >
                Delete
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ==================== OPPORTUNITY EDITOR DRAWER ==================== */}
      {editingOpp && (
        <div
          className="admin-drawer-backdrop"
          onClick={(e) => e.target === e.currentTarget && setEditingOpp(null)}
        >
          <aside className="admin-drawer">
            <div className="admin-drawer__head">
              <h2>{editingOpp._existing ? "Edit Opportunity" : "Add Opportunity"}</h2>
              <button type="button" className="admin-btn" onClick={() => setEditingOpp(null)}>
                Cancel
              </button>
            </div>
            <form onSubmit={saveOpportunity} style={{ display: "grid", gap: 16 }}>
              <div className="admin-field">
                <label>Position Title</label>
                <input
                  className="admin-input"
                  required
                  value={editingOpp.title}
                  onChange={(e) => setEditingOpp((p) => ({ ...p, title: e.target.value }))}
                />
              </div>
              <div className="admin-field">
                <label>Description</label>
                <textarea
                  className="admin-textarea"
                  rows={3}
                  required
                  value={editingOpp.description}
                  onChange={(e) => setEditingOpp((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
              <div className="admin-field">
                <label>Responsibilities</label>
                <textarea
                  className="admin-textarea"
                  rows={4}
                  value={editingOpp.responsibilities || ""}
                  onChange={(e) =>
                    setEditingOpp((p) => ({ ...p, responsibilities: e.target.value }))
                  }
                />
              </div>
              <div className="admin-field">
                <label>Required Skills (comma-separated)</label>
                <input
                  className="admin-input"
                  value={editingOpp.skills || ""}
                  onChange={(e) => setEditingOpp((p) => ({ ...p, skills: e.target.value }))}
                />
              </div>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label>Openings</label>
                  <input
                    className="admin-input"
                    type="number"
                    min="0"
                    value={editingOpp.openings ?? 1}
                    onChange={(e) =>
                      setEditingOpp((p) => ({ ...p, openings: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Application Deadline</label>
                  <input
                    className="admin-input"
                    type="date"
                    value={editingOpp.deadline || ""}
                    onChange={(e) => setEditingOpp((p) => ({ ...p, deadline: e.target.value }))}
                  />
                </div>
              </div>
              <label className="admin-toggle-row">
                <span>Published on public website</span>
                <input
                  type="checkbox"
                  checked={editingOpp.published !== false}
                  onChange={(e) => setEditingOpp((p) => ({ ...p, published: e.target.checked }))}
                />
              </label>
              <label className="admin-toggle-row">
                <span>Accepting applications</span>
                <input
                  type="checkbox"
                  checked={editingOpp.acceptingApplications !== false}
                  onChange={(e) =>
                    setEditingOpp((p) => ({ ...p, acceptingApplications: e.target.checked }))
                  }
                />
              </label>
              <label className="admin-toggle-row">
                <span>Mark as filled</span>
                <input
                  type="checkbox"
                  checked={Boolean(editingOpp.filled)}
                  onChange={(e) => setEditingOpp((p) => ({ ...p, filled: e.target.checked }))}
                />
              </label>
              <button type="submit" className="admin-btn admin-btn--primary" style={{ padding: "12px" }}>
                {editingOpp._existing ? "Save Changes" : "Create Opportunity"}
              </button>
            </form>
          </aside>
        </div>
      )}

      {toast && (
        <div className={`admin-toast ${toast.isError ? "is-error" : ""}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}
