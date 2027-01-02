import { NextResponse } from "next/server";
import { findInappropriateFields } from "../../../lib/contentFilter";
import { sendEnquiryNotification } from "../../../lib/email";
import { checkRateLimit } from "../../../lib/rateLimit";
import { createEnquiry, isValidEmail, isValidPhone } from "../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const limit = checkRateLimit(request, "enquiries-post", {
    max: 6,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many enquiries sent. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();

    // Lightweight honeypot spam trap (silently accept bots without storing/emailing)
    if (String(body?.website || body?.company_url || "").trim()) {
      return NextResponse.json(
        { ok: true, enquiry: { id: "ENQ-RECEIVED", submittedAt: new Date().toISOString() } },
        { status: 201 }
      );
    }

    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const phone = String(body?.phone || "").trim();
    const company = String(body?.company || "").trim();
    const service = String(body?.service || "").trim();
    const budget = String(body?.budget || "").trim();
    const message = String(body?.message || "").trim();

    const errors = {};
    if (name.length < 2 || name.length > 120) {
      errors.name = "Please enter your name.";
    }
    if (!isValidEmail(email)) {
      errors.email = "Please enter a valid email address.";
    }
    if (phone && !isValidPhone(phone)) {
      errors.phone = "Please enter a valid phone number.";
    }
    if (message.length < 10 || message.length > 3000) {
      errors.message = "Please share a brief description of your project (at least 10 characters).";
    }

    // Centralised inappropriate-language validation across all text fields
    const flaggedFields = findInappropriateFields({
      name,
      company,
      service,
      budget,
      message,
    });
    Object.assign(errors, flaggedFields);

    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        {
          error:
            Object.keys(flaggedFields).length > 0
              ? "Please review your response and remove inappropriate language before submitting."
              : "Please review the highlighted fields.",
          fields: errors,
        },
        { status: 400 }
      );
    }

    const saved = await createEnquiry({
      name,
      email,
      phone,
      company,
      service,
      budget,
      message,
    });

    // Notify via Resend without failing the request if email delivery fails
    sendEnquiryNotification(saved).catch((err) => {
      console.error("[enquiries POST email]", err);
    });

    return NextResponse.json(
      { ok: true, enquiry: { id: saved.id, submittedAt: saved.submittedAt } },
      { status: 201 }
    );
  } catch (error) {
    console.error("[enquiries POST]", error);
    return NextResponse.json(
      { error: "Unable to send your enquiry right now. Please try again." },
      { status: 500 }
    );
  }
}
