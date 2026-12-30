import { NextResponse } from "next/server";
import { requireAdminAuth, unauthorizedResponse } from "../../../../lib/auth";
import { createOpportunity, getAllOpportunities } from "../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const opportunities = await getAllOpportunities();
    return NextResponse.json({ opportunities });
  } catch (error) {
    console.error("[admin opportunities GET]", error);
    return NextResponse.json(
      { error: "Unable to load opportunities." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const body = await request.json();
    const title = String(body?.title || "").trim();
    const description = String(body?.description || "").trim();

    if (title.length < 2 || description.length < 10) {
      return NextResponse.json(
        { error: "Title and a clear description are required." },
        { status: 400 }
      );
    }

    const created = await createOpportunity(body, auth.user?.name || "Admin");
    return NextResponse.json({ opportunity: created }, { status: 201 });
  } catch (error) {
    console.error("[admin opportunities POST]", error);
    return NextResponse.json(
      { error: "Unable to create opportunity." },
      { status: 500 }
    );
  }
}
