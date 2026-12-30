import { NextResponse } from "next/server";
import { requireAdminAuth, unauthorizedResponse } from "../../../../lib/auth";
import { getSiteSettings, updateSiteSettings } from "../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const settings = await getSiteSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("[admin settings GET]", error);
    return NextResponse.json(
      { error: "Unable to load website settings." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const patch = await request.json();
    if (!patch || typeof patch !== "object") {
      return NextResponse.json(
        { error: "Invalid settings payload." },
        { status: 400 }
      );
    }

    const updated = await updateSiteSettings(patch, auth.user?.name || "Admin");
    return NextResponse.json({ settings: updated });
  } catch (error) {
    console.error("[admin settings PATCH]", error);
    return NextResponse.json(
      { error: "Unable to save website settings." },
      { status: 500 }
    );
  }
}
