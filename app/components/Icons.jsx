export function ArrowIcon({ className = "" }) {
  return (
    <svg className={`icon icon-arrow ${className}`} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 13 13 3M6 3h7v7" />
    </svg>
  );
}

export function MailIcon() {
  return (
    <svg className="icon icon-mail" viewBox="0 0 18 18" aria-hidden="true">
      <rect x="2" y="3.5" width="14" height="11" rx="1" />
      <path d="m2.8 4.4 6.2 5 6.2-5" />
    </svg>
  );
}

export function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
      <path d="M8 10v6M8 7.4v.1M11.5 16v-3.3c0-1.8 1.1-3 2.9-3s2.9 1.2 2.9 3V16" />
    </svg>
  );
}

export function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <circle cx="12" cy="12" r="3.4" />
      <circle cx="17.3" cy="6.8" r=".7" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function GitHubIcon() {
  return (
    <svg className="github-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.9a9.1 9.1 0 0 0-2.88 17.73c.46.08.62-.2.62-.44v-1.72c-2.53.55-3.06-1.07-3.06-1.07-.42-1.06-1.02-1.34-1.02-1.34-.83-.57.06-.56.06-.56.92.07 1.4.94 1.4.94.81 1.39 2.14.99 2.66.76.08-.59.32-.99.57-1.22-2.02-.23-4.14-1.01-4.14-4.49 0-.99.35-1.8.93-2.44-.09-.23-.4-1.15.09-2.4 0 0 .76-.24 2.5.93A8.7 8.7 0 0 1 12 7.37c.77 0 1.54.1 2.27.31 1.73-1.17 2.49-.93 2.49-.93.49 1.25.18 2.17.09 2.4.58.64.93 1.45.93 2.44 0 3.49-2.12 4.26-4.14 4.49.32.28.61.82.61 1.65v2.45c0 .24.16.52.62.44A9.1 9.1 0 0 0 12 2.9Z" />
    </svg>
  );
}

export function ServiceIcon({ type }) {
  if (type === "code") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />
      </svg>
    );
  }
  if (type === "app") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="6" y="2.5" width="12" height="19" rx="2" />
        <path d="M10 18h4M9.5 6.5h5" />
      </svg>
    );
  }
  if (type === "layout") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="1.5" />
        <path d="M3 9h18M9 9v11" />
      </svg>
    );
  }
  if (type === "brand") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3 21 8v8l-9 5-9-5V8l9-5Z" />
        <path d="M12 12 21 8M12 12 3 8M12 12v9" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m10 8.5 6 3.5-6 3.5Z" />
    </svg>
  );
}

export function UploadIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" />
      <path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" />
    </svg>
  );
}

export function CheckCircleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="m8 12.2 2.7 2.8 5.5-5.8" />
    </svg>
  );
}
