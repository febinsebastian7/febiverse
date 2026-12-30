import { NextResponse } from "next/server";
import {
  createSessionToken,
  setSessionCookie,
  verifyAdminCredentials,
} from "../../../../../lib/auth";
import { checkRateLimit } from "../../../../../lib/rateLimit";
import { logActivity } from "../../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const limit = checkRateLimit(request, "admin-login", {
    max: 10,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const username = String(body?.username || "").trim();
    const password = String(body?.password || "");

    if (!username || !password) {
      return NextResponse.json(
        { error: "Please enter both your username and password." },
        { status: 400 }
      );
    }

    const result = verifyAdminCredentials(username, password);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      );
    }

    const token = createSessionToken(result.user);
    const response = NextResponse.json({
      ok: true,
      user: result.user,
    });
    setSessionCookie(response, token);

    await logActivity({
      type: "admin_login",
      title: "Admin signed in",
      detail: result.user.username,
      actor: result.user.name,
    });

    return response;
  } catch (error) {
    console.error("[admin login POST]", error);
    return NextResponse.json(
      { error: "Unable to complete sign-in right now." },
      { status: 500 }
    );
  }
}
