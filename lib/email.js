/**
 * Server-only Resend email notification service (zero extra dependencies).
 *
 * Uses RESEND_API_KEY, RESEND_FROM_EMAIL, and FORM_NOTIFICATION_EMAIL.
 * Never throws: failed notifications are logged clearly so a saved submission
 * is never lost.
 */

if (typeof window !== "undefined") {
  throw new Error("lib/email.js must never be imported in client components.");
}

const DEFAULT_TO = "febiverse@gmail.com";
const DEFAULT_FROM = "FEBIVERSE <notifications@febiverse.com>";

export function isResendConfigured() {
  return Boolean(String(process.env.RESEND_API_KEY || "").trim());
}

export function getNotificationRecipient() {
  return String(process.env.FORM_NOTIFICATION_EMAIL || DEFAULT_TO).trim() || DEFAULT_TO;
}

export function getFromAddress() {
  return String(process.env.RESEND_FROM_EMAIL || DEFAULT_FROM).trim() || DEFAULT_FROM;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatTimestamp(iso) {
  try {
    return new Date(iso || Date.now()).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    });
  } catch {
    return String(iso || new Date().toISOString());
  }
}

function formatBytes(bytes) {
  const num = Number(bytes || 0);
  if (!num) return "—";
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

function buildRowsHtml(rows) {
  return rows
    .filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== "")
    .map(
      ([label, val, isLink]) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #22242a;width:155px;vertical-align:top;color:#8a8f99;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">
            ${escapeHtml(label)}
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #22242a;color:#f5f6f8;font-size:13.5px;line-height:1.55;vertical-align:top;word-break:break-word;">
            ${
              isLink
                ? `<a href="${escapeHtml(val)}" style="color:#f5f6f8;text-decoration:underline;">${escapeHtml(val)}</a>`
                : escapeHtml(val).replace(/\n/g, "<br/>")
            }
          </td>
        </tr>`
    )
    .join("");
}

function buildBrandedHtml({ eyebrow, title, subtitle, referenceId, rows, messageLabel, messageBody, footerNote }) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#050506;color:#f5f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#050506;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#0b0b0e;border:1px solid #262830;border-radius:14px;overflow:hidden;">
            <tr>
              <td style="padding:26px 28px 20px;border-bottom:1px solid #1f2128;">
                <div style="font-size:18px;font-weight:800;letter-spacing:0.12em;color:#ffffff;">
                  FEBIVERSE<span style="color:#7c818c;">.</span>
                </div>
                <div style="margin-top:16px;font-size:10.5px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#8a8f99;">
                  ${escapeHtml(eyebrow)}
                </div>
                <h1 style="margin:6px 0 6px;font-size:22px;font-weight:600;line-height:1.25;color:#ffffff;">
                  ${escapeHtml(title)}
                </h1>
                <p style="margin:0;font-size:13px;color:#9ea4b0;">
                  ${escapeHtml(subtitle)}
                </p>
                ${
                  referenceId
                    ? `<div style="display:inline-block;margin-top:12px;padding:4px 10px;border:1px solid #323540;border-radius:999px;font-size:11px;font-weight:600;letter-spacing:0.06em;color:#d7dae0;">
                        REF: ${escapeHtml(referenceId)}
                      </div>`
                    : ""
                }
              </td>
            </tr>
            <tr>
              <td style="padding:8px 28px 22px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                  ${buildRowsHtml(rows)}
                </table>
                ${
                  messageBody
                    ? `<div style="margin-top:20px;padding:16px;background:#111217;border:1px solid #23252d;border-radius:10px;">
                        <div style="margin-bottom:8px;font-size:10.5px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#8a8f99;">
                          ${escapeHtml(messageLabel || "Message")}
                        </div>
                        <div style="font-size:13.5px;line-height:1.65;color:#f0f2f5;white-space:pre-wrap;">${escapeHtml(messageBody)}</div>
                      </div>`
                    : ""
                }
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px 24px;border-top:1px solid #1f2128;color:#737882;font-size:12px;line-height:1.5;">
                ${escapeHtml(footerNote || "Review and manage this submission in the FEBIVERSE Admin Dashboard (/admin).")}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildPlainText({ eyebrow, title, referenceId, rows, messageLabel, messageBody }) {
  const lines = [
    `FEBIVERSE — ${eyebrow}`,
    title,
    referenceId ? `Reference: ${referenceId}` : "",
    "",
    ...rows
      .filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== "")
      .map(([label, val]) => `${label}: ${val}`),
  ];
  if (messageBody) {
    lines.push("", `${messageLabel || "Message"}:`, messageBody);
  }
  lines.push("", "Manage this submission in /admin.");
  return lines.filter((line, idx) => line !== "" || lines[idx - 1] !== "").join("\n");
}

const DEFAULT_APPLICANT_FROM = "FEBIVERSE <hello@febiverse.com>";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function getApplicantFromAddress() {
  return String(process.env.RESEND_APPLICANT_FROM_EMAIL || DEFAULT_APPLICANT_FROM).trim() || DEFAULT_APPLICANT_FROM;
}

function isValidEmailAddress(value) {
  return EMAIL_PATTERN.test(String(value || "").trim());
}

function buildApplicantConfirmationHtml({ fullName }) {
  const safeName = escapeHtml(String(fullName || "").trim() || "Applicant");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Your application has been received | FEBIVERSE</title>
  </head>
  <body style="margin:0;padding:0;background:#050506;color:#f5f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#050506;padding:36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#0b0b0e;border:1px solid #262830;border-radius:14px;overflow:hidden;">
            <tr>
              <td style="padding:28px 32px 22px;border-bottom:1px solid #1f2128;">
                <div style="font-size:18px;font-weight:800;letter-spacing:0.12em;color:#ffffff;">
                  FEBIVERSE<span style="color:#7c818c;">.</span>
                </div>
                <div style="margin-top:18px;font-size:10.5px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#8a8f99;">
                  Application Received
                </div>
                <h1 style="margin:8px 0 0;font-size:23px;font-weight:600;line-height:1.28;color:#ffffff;">
                  Thank you for applying to FEBIVERSE
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:26px 32px 28px;font-size:14.5px;line-height:1.72;color:#d7dae0;">
                <p style="margin:0 0 18px;color:#ffffff;font-weight:500;">Hello ${safeName},</p>
                <p style="margin:0 0 16px;">Thank you for your interest in joining FEBIVERSE!</p>
                <p style="margin:0 0 16px;">
                  We are pleased to confirm that your application has been successfully submitted and is now under review.
                </p>
                <p style="margin:0 0 16px;">
                  Our team will carefully review your application. If you are shortlisted, we will contact you with further updates regarding the selection process.
                </p>
                <p style="margin:0 0 24px;">Thank you for considering FEBIVERSE as your next opportunity.</p>
                <p style="margin:0;color:#ffffff;line-height:1.6;">
                  Warm regards,<br />
                  <strong>Team FEBIVERSE</strong><br />
                  <a href="mailto:hello@febiverse.com" style="color:#a9aeb8;text-decoration:none;">hello@febiverse.com</a>
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px 22px;border-top:1px solid #1f2128;color:#737882;font-size:11.5px;line-height:1.5;">
                This is an automated confirmation of your application submission.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildApplicantConfirmationText({ fullName }) {
  const name = String(fullName || "").trim() || "Applicant";
  return [
    `Hello ${name},`,
    "",
    "Thank you for your interest in joining FEBIVERSE!",
    "",
    "We are pleased to confirm that your application has been successfully submitted and is now under review.",
    "",
    "Our team will carefully review your application. If you are shortlisted, we will contact you with further updates regarding the selection process.",
    "",
    "Thank you for considering FEBIVERSE as your next opportunity.",
    "",
    "Warm regards,",
    "Team FEBIVERSE",
    "hello@febiverse.com",
    "",
    "This is an automated confirmation of your application submission.",
  ].join("\n");
}

async function sendResendEmail({
  from,
  to,
  subject,
  html,
  text,
  replyTo,
  idempotencyKey,
  logTag = "[email]",
}) {
  const apiKey = String(process.env.RESEND_API_KEY || "").trim();
  if (!apiKey) {
    console.info(`${logTag} Skipped email — RESEND_API_KEY is not configured.`);
    return { sent: false, skipped: true, reason: "missing_api_key" };
  }

  const recipient = String(to || getNotificationRecipient()).trim();
  if (!isValidEmailAddress(recipient)) {
    console.warn(`${logTag} Skipped email — invalid or missing recipient address.`);
    return { sent: false, skipped: true, reason: "invalid_email" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: from || getFromAddress(),
        to: [recipient],
        subject,
        html,
        text,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
      cache: "no-store",
    });

    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error(`${logTag} Resend API error:`, res.status, body);
      return { sent: false, skipped: false, error: body?.message || `HTTP ${res.status}` };
    }

    return { sent: true, id: body?.id || null };
  } catch (error) {
    console.error(`${logTag} Network failure sending Resend email:`, error);
    return { sent: false, skipped: false, error: error?.message || "Network error" };
  }
}

export async function sendApplicationNotification(application) {
  const resumeLabel = application.resume
    ? `${application.resume.originalName} (${formatBytes(application.resume.size)})`
    : "No file attached";

  const rows = [
    ["Role", application.positionTitle || application.position],
    ["Applicant", application.fullName],
    ["Email", application.email],
    ["Phone", application.phone],
    ["Location", application.location],
    ["Current Status", application.currentStatus],
    ["Institution", application.institution || "—"],
    ["Area of Interest", application.areaOfInterest],
    ["Skills", application.skills],
    ["Portfolio", application.portfolioUrl, Boolean(application.portfolioUrl)],
    ["LinkedIn", application.linkedinUrl, Boolean(application.linkedinUrl)],
    ["GitHub", application.githubUrl, Boolean(application.githubUrl)],
    ["Resume PDF", resumeLabel],
    ["Submitted At", formatTimestamp(application.submittedAt)],
  ];

  const payload = {
    eyebrow: "New Career Application",
    title: `${application.fullName} — ${application.positionTitle || application.position}`,
    subtitle: "Submitted via the Grow with Febiverse careers portal.",
    referenceId: application.id,
    rows,
    messageLabel: "Why They Want to Join Febiverse",
    messageBody: application.motivation,
    footerNote:
      "Open the FEBIVERSE Admin Dashboard (/admin) to view the private PDF resume, update status, or add internal notes.",
  };

  return sendResendEmail({
    subject: `[FEBIVERSE] New Application: ${application.fullName} (${application.positionTitle || application.position})`,
    html: buildBrandedHtml(payload),
    text: buildPlainText(payload),
    replyTo: application.email,
    idempotencyKey: `application-${application.id}`,
    logTag: "[email:admin-notification]",
  });
}

export async function sendApplicantConfirmation(application) {
  const applicantEmail = String(application?.email || "").trim().toLowerCase();
  if (!isValidEmailAddress(applicantEmail)) {
    console.warn("[email:applicant-confirmation] Skipped — invalid or missing applicant email.");
    return { sent: false, skipped: true, reason: "invalid_email" };
  }

  return sendResendEmail({
    from: getApplicantFromAddress(),
    to: applicantEmail,
    subject: "Your application has been received | FEBIVERSE",
    html: buildApplicantConfirmationHtml({ fullName: application.fullName }),
    text: buildApplicantConfirmationText({ fullName: application.fullName }),
    replyTo: "hello@febiverse.com",
    idempotencyKey: `application-confirmation-${application.id}`,
    logTag: "[email:applicant-confirmation]",
  });
}

export async function sendEnquiryNotification(enquiry) {
  const rows = [
    ["Client", enquiry.name],
    ["Email", enquiry.email],
    ["Phone", enquiry.phone || "—"],
    ["Company", enquiry.company || "—"],
    ["Service", enquiry.service || "General Enquiry"],
    ["Budget", enquiry.budget || "—"],
    ["Submitted At", formatTimestamp(enquiry.submittedAt)],
  ];

  const payload = {
    eyebrow: "New Project Enquiry",
    title: `${enquiry.name}${enquiry.service ? ` — ${enquiry.service}` : ""}`,
    subtitle: "Submitted via the Start a Project form on febiverse.com.",
    referenceId: enquiry.id,
    rows,
    messageLabel: "Project Brief",
    messageBody: enquiry.message,
    footerNote:
      "Reply directly to this email to respond to the client, or track status in /admin.",
  };

  return sendResendEmail({
    subject: `[FEBIVERSE] Project Enquiry: ${enquiry.name}${enquiry.service ? ` (${enquiry.service})` : ""}`,
    html: buildBrandedHtml(payload),
    text: buildPlainText(payload),
    replyTo: enquiry.email,
    idempotencyKey: `enquiry-${enquiry.id}`,
    logTag: "[email:enquiry-notification]",
  });
}

export {
  buildBrandedHtml as _buildBrandedHtml,
  buildPlainText as _buildPlainText,
  buildApplicantConfirmationHtml as _buildApplicantConfirmationHtml,
  buildApplicantConfirmationText as _buildApplicantConfirmationText,
};
