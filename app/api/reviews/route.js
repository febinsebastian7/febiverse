import { NextResponse } from "next/server";
import { findInappropriateFields } from "../../../lib/contentFilter";
import { checkRateLimit } from "../../../lib/rateLimit";
import {
  createReview,
  getApprovedReviews,
  normalizeWebsiteUrl,
} from "../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const REVIEW_SUCCESS_MESSAGE =
  "Thank you for sharing your experience with FEBIVERSE. Your review has been submitted and is awaiting approval.";

export async function GET() {
  try {
    const reviews = await getApprovedReviews();
    return NextResponse.json(
      { reviews },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[reviews GET]", error);
    return NextResponse.json(
      { error: "Unable to load client reviews right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request) {
  const limit = checkRateLimit(request, "reviews-post", {
    max: 5,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();

    // Lightweight honeypot spam trap (silently accept bots without storing)
    if (String(body?.company_fax || body?.website_confirm || "").trim()) {
      return NextResponse.json(
        { ok: true, message: REVIEW_SUCCESS_MESSAGE },
        { status: 201 }
      );
    }

    const clientName = String(body?.clientName || "").trim();
    const businessName = String(body?.businessName || "").trim();
    const rawWebsiteUrl = String(body?.websiteUrl || "").trim();
    const ratingNum = Number(body?.rating);
    const reviewText = String(body?.reviewText || "").trim();

    const errors = {};

    if (clientName.length < 2 || clientName.length > 100) {
      errors.clientName = "Please enter the website owner's name (2–100 characters).";
    }
    if (businessName.length > 120) {
      errors.businessName = "Business name must be 120 characters or fewer.";
    }

    const parsedUrl = normalizeWebsiteUrl(rawWebsiteUrl);
    if (!parsedUrl) {
      errors.websiteUrl = "Please enter a valid website domain or http/https URL.";
    }

    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      errors.rating = "Please select a star rating between 1 and 5.";
    }

    if (reviewText.length < 15 || reviewText.length > 800) {
      errors.reviewText = "Please share a short review between 15 and 800 characters.";
    }

    // Centralised inappropriate-language validation
    const flaggedFields = findInappropriateFields({
      clientName,
      businessName,
      reviewText,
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

    await createReview({
      clientName,
      businessName,
      websiteUrl: parsedUrl.url,
      websiteDomain: parsedUrl.domain,
      rating: ratingNum,
      reviewText,
    });

    return NextResponse.json(
      { ok: true, message: REVIEW_SUCCESS_MESSAGE },
      { status: 201 }
    );
  } catch (error) {
    console.error("[reviews POST]", error);
    return NextResponse.json(
      { error: "Unable to submit your review right now. Please try again later." },
      { status: 500 }
    );
  }
}
