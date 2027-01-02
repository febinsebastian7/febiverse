import Link from "next/link";
import { findApplicationTrackingByToken } from "../../../lib/store";
import { applicationProgressStages, getApplicationStatusMeta, siteName } from "../../site";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Application Status | ${siteName}`,
  description: "Check the current status of your FEBIVERSE application.",
  robots: { index: false, follow: false },
};

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      dateStyle: "long",
      timeZone: "Asia/Kolkata",
    });
  } catch {
    return String(iso);
  }
}

function formatDateTime(iso) {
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

export default async function ApplicationTrackPage({ params }) {
  const { token } = await params;
  const application = await findApplicationTrackingByToken(
    typeof token === "string" ? token.trim() : ""
  );

  return (
    <main className="track-page">
      <header className="grow-page__header">
        <Link className="brand brand--metallic" href="/">
          {siteName}
          <span>.</span>
        </Link>
        <div className="grow-page__header-actions">
          <Link className="about-page__back" href="/">
            BACK TO HOME
          </Link>
        </div>
      </header>

      <section className="track-page__container">
        {!application ? (
          <div className="track-card glass-panel">
            <p className="section-label">
              <span>[ STATUS ]</span>TRACKING LINK UNAVAILABLE
            </p>
            <h1>
              We couldn&apos;t find this <em>application.</em>
            </h1>
            <p className="track-card__lead">
              This tracking link may be invalid or no longer active. Please
              check that you opened the full link from your confirmation screen
              or email.
            </p>
            <div className="track-card__actions">
              <Link className="button-fill" href="/grow">
                VIEW OPPORTUNITIES
              </Link>
              <Link className="button-outline" href="/">
                BACK TO FEBIVERSE
              </Link>
            </div>
          </div>
        ) : (
          <div className="track-card glass-panel">
            <div className="track-card__head">
              <p className="section-label">
                <span>[ TRACKING ]</span>APPLICATION STATUS
              </p>
              <span
                className={`track-status-pill ${
                  application.status === "rejected"
                    ? "is-closed"
                    : application.status === "accepted"
                    ? "is-selected"
                    : ""
                }`}
              >
                {application.statusLabel}
              </span>
            </div>

            <h1>
              {application.applicantName}
            </h1>
            <p className="track-card__position">{application.positionTitle}</p>

            <div className="track-status-summary">
              <span className="track-status-summary__label">CURRENT STATUS</span>
              <strong>{application.statusLabel}</strong>
              <p>{application.statusDescription}</p>
            </div>

            <div className="track-meta">
              <div>
                <span>SUBMITTED</span>
                <strong>{formatDate(application.submittedAt)}</strong>
              </div>
              <div>
                <span>LAST UPDATED</span>
                <strong>{formatDateTime(application.updatedAt)}</strong>
              </div>
            </div>

            <div className="track-progress" aria-label="Application progress">
              <p className="track-section-title">PROGRESS</p>
              <ol className="track-stages">
                {applicationProgressStages.map((stageKey, index) => {
                  const stageMeta = getApplicationStatusMeta(stageKey);
                  const isRejected = application.status === "rejected";
                  const isReached = !isRejected && application.step >= index;
                  const isCurrent = !isRejected && application.step === index;
                  return (
                    <li
                      key={stageKey}
                      className={`track-stage ${isReached ? "is-reached" : ""} ${
                        isCurrent ? "is-current" : ""
                      }`}
                    >
                      <span className="track-stage__dot" aria-hidden="true" />
                      <div>
                        <strong>{stageMeta.label}</strong>
                        <span>{stageMeta.description}</span>
                      </div>
                    </li>
                  );
                })}
                {application.status === "rejected" && (
                  <li className="track-stage is-rejected is-current">
                    <span className="track-stage__dot" aria-hidden="true" />
                    <div>
                      <strong>{application.statusLabel}</strong>
                      <span>{application.statusDescription}</span>
                    </div>
                  </li>
                )}
              </ol>
            </div>

            {application.timeline && application.timeline.length > 0 && (
              <div className="track-history">
                <p className="track-section-title">STATUS HISTORY</p>
                <ul className="track-timeline">
                  {application.timeline.map((entry, idx) => (
                    <li key={`${entry.status}-${entry.changedAt}-${idx}`}>
                      <strong>{entry.label}</strong>
                      <span>{entry.description}</span>
                      <time>{formatDateTime(entry.changedAt)}</time>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="track-card__actions">
              <Link className="button-outline" href="/">
                BACK TO FEBIVERSE
              </Link>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
