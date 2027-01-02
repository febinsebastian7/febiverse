import { NextResponse } from "next/server";
import { requireAdminAuth } from "../../../lib/auth";
import { findInappropriateFields } from "../../../lib/contentFilter";
import {
  sendApplicantConfirmation,
  sendApplicationNotification,
} from "../../../lib/email";
import { checkRateLimit } from "../../../lib/rateLimit";
import { siteUrl } from "../../site";
import {
  MAX_RESUME_BYTES,
  createApplication,
  findOpportunityById,
  isAllowedApplicantStatus,
  isPdfBuffer,
  isValidEmail,
  isValidPhone,
  readAllApplications,
  sanitizeFilename,
  sanitizeOptionalUrl,
  toPublicAdminRecord,
} from "../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const limit = checkRateLimit(request, "applications-post", {
    max: 6,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    const formData = await request.formData();

    // Lightweight honeypot spam trap (silently accept bots without storing/emailing)
    if (String(formData.get("website") || formData.get("company_url") || "").trim()) {
      return NextResponse.json(
        {
          ok: true,
          application: {
            id: "FBV-RECEIVED",
            position: String(formData.get("position") || ""),
            positionTitle: "",
            submittedAt: new Date().toISOString(),
            status: "new",
          },
        },
        { status: 201 }
      );
    }

    const fullName = String(formData.get("fullName") || "").trim();
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const phone = String(formData.get("phone") || "").trim();
    const location = String(formData.get("location") || "").trim();
    const currentStatus = String(formData.get("currentStatus") || "").trim();
    const institution = String(formData.get("institution") || "").trim();
    const position = String(formData.get("position") || "").trim();
    const areaOfInterest = String(formData.get("areaOfInterest") || "").trim();
    const skills = String(formData.get("skills") || "").trim();
    const motivation = String(formData.get("motivation") || "").trim();

    const portfolioUrl = sanitizeOptionalUrl(formData.get("portfolioUrl"));
    const linkedinUrl = sanitizeOptionalUrl(formData.get("linkedinUrl"));
    const githubUrl = sanitizeOptionalUrl(formData.get("githubUrl"));

    const resumeEntry = formData.get("resume");

    const errors = {};

    const opportunity = await findOpportunityById(position);
    if (!opportunity) {
      errors.position = "Please select one of the available opportunities.";
    } else if (!opportunity.published || !opportunity.acceptingApplications || opportunity.filled) {
      errors.position = "This opportunity is no longer accepting applications.";
    }

    if (fullName.length < 2 || fullName.length > 120) {
      errors.fullName = "Please enter your full name.";
    }
    if (!isValidEmail(email)) {
      errors.email = "Please enter a valid email address.";
    }
    if (!isValidPhone(phone)) {
      errors.phone = "Please enter a valid phone number.";
    }
    if (location.length < 2 || location.length > 120) {
      errors.location = "Please enter your current location.";
    }
    if (!isAllowedApplicantStatus(currentStatus)) {
      errors.currentStatus = "Please select your current status.";
    }
    if (institution.length > 160) {
      errors.institution = "College or institution name is too long.";
    }
    if (areaOfInterest.length < 2 || areaOfInterest.length > 160) {
      errors.areaOfInterest = "Please tell us your primary area of interest.";
    }
    if (skills.length < 2 || skills.length > 800) {
      errors.skills = "Please list your key technical or creative skills.";
    }
    if (portfolioUrl === null) {
      errors.portfolioUrl = "Please enter a valid portfolio URL.";
    }
    if (linkedinUrl === null) {
      errors.linkedinUrl = "Please enter a valid LinkedIn profile URL.";
    }
    if (githubUrl === null) {
      errors.githubUrl = "Please enter a valid GitHub profile URL.";
    }
    if (motivation.length < 20 || motivation.length > 2500) {
      errors.motivation =
        "Please share a short note (at least 20 characters) on why you would like to join Febiverse.";
    }

    if (!resumeEntry || typeof resumeEntry === "string") {
      errors.resume = "Please upload your resume as a PDF file.";
    } else if (resumeEntry.size === 0) {
      errors.resume = "The uploaded PDF file appears to be empty.";
    } else if (resumeEntry.size > MAX_RESUME_BYTES) {
      errors.resume = "Resume file must be 5 MB or smaller.";
    } else {
      const lowerName = String(resumeEntry.name || "").toLowerCase();
      if (
        resumeEntry.type !== "application/pdf" &&
        !lowerName.endsWith(".pdf")
      ) {
        errors.resume = "Only PDF resumes (.pdf) are accepted.";
      }
    }

    // Centralised inappropriate-language validation across all text fields
    const flaggedFields = findInappropriateFields({
      fullName,
      location,
      institution,
      areaOfInterest,
      skills,
      motivation,
    });
    Object.assign(errors, flaggedFields);

    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        {
          error:
            Object.keys(flaggedFields).length > 0
              ? "Please review your response and remove inappropriate language before submitting."
              : "Please review the highlighted fields and try again.",
          fields: errors,
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await resumeEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!isPdfBuffer(buffer)) {
      return NextResponse.json(
        {
          error: "Invalid PDF file.",
          fields: {
            resume:
              "The uploaded file does not appear to be a valid PDF document.",
          },
        },
        { status: 400 }
      );
    }

    const saved = await createApplication(
      {
        fullName,
        email,
        phone,
        location,
        currentStatus,
        institution,
        position,
        areaOfInterest,
        skills,
        portfolioUrl: portfolioUrl || "",
        linkedinUrl: linkedinUrl || "",
        githubUrl: githubUrl || "",
        motivation,
      },
      {
        buffer,
        originalName: sanitizeFilename(resumeEntry.name),
        size: buffer.length,
      }
    );

    const trackingUrl = saved.trackingUrl || "";
    const absoluteTrackingUrl = trackingUrl
      ? `${siteUrl.replace(/\/$/, "")}${trackingUrl}`
      : "";

    // Send both admin notification and applicant confirmation independently
    // using the saved, validated application record. Failures are logged
    // separately and never invalidate the persisted submission.
    await Promise.allSettled([
      sendApplicationNotification(saved).catch((err) => {
        console.error("[applications POST admin email]", err);
      }),
      sendApplicantConfirmation(saved, {
        trackingUrl: absoluteTrackingUrl,
      }).catch((err) => {
        console.error("[applications POST applicant email]", err);
      }),
    ]);

    return NextResponse.json(
      {
        ok: true,
        application: {
          id: saved.id,
          position: saved.position,
          positionTitle: saved.positionTitle,
          submittedAt: saved.submittedAt,
          status: saved.status,
          trackingUrl,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[applications POST]", error);
    return NextResponse.json(
      {
        error:
          "We could not save your application right now. Please try again in a moment.",
      },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.message }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const positionFilter = (searchParams.get("position") || "").trim();
    const statusFilter = (searchParams.get("status") || "").trim().toLowerCase();
    const searchFilter = (searchParams.get("search") || "").trim().toLowerCase();

    const records = await readAllApplications();

    const filtered = records.filter((record) => {
      if (positionFilter && record.position !== positionFilter) return false;
      if (statusFilter && String(record.status).toLowerCase() !== statusFilter) {
        return false;
      }
      if (searchFilter) {
        const haystack = [
          record.id,
          record.fullName,
          record.email,
          record.skills,
          record.areaOfInterest,
          record.institution,
          record.location,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(searchFilter)) return false;
      }
      return true;
    });

    return NextResponse.json({
      count: filtered.length,
      applications: filtered.map(toPublicAdminRecord),
    });
  } catch (error) {
    console.error("[applications GET]", error);
    return NextResponse.json(
      { error: "Unable to load applications." },
      { status: 500 }
    );
  }
}
