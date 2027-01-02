import { NextResponse } from "next/server";
import { checkRateLimit } from "../../../../lib/rateLimit";
import {
  findApplicationTrackingByToken,
  isValidTrackingTokenFormat,
} from "../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request, context) {
  const limit = checkRateLimit(request, "track-get", {
    max: 20,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many tracking requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSec),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  try {
    const { token } = await context.params;
    const rawToken = String(token || "").trim();

    if (!isValidTrackingTokenFormat(rawToken)) {
      return NextResponse.json(
        { error: "Application tracking record not found." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    const tracking = await findApplicationTrackingByToken(rawToken);
    if (!tracking) {
      return NextResponse.json(
        { error: "Application tracking record not found." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      { application: tracking },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[track GET]", error);
    return NextResponse.json(
      { error: "Unable to check application status right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
