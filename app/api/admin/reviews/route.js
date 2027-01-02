import { NextResponse } from "next/server";
import { requireAdminAuth, unauthorizedResponse } from "../../../../lib/auth";
import { getAllReviews } from "../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const { searchParams } = new URL(request.url);
    const statusFilter = String(searchParams.get("status") || "").trim().toLowerCase();

    const all = await getAllReviews();
    const counts = {
      all: all.length,
      pending: all.filter((r) => r.status === "pending").length,
      approved: all.filter((r) => r.status === "approved").length,
      rejected: all.filter((r) => r.status === "rejected").length,
    };

    const filtered =
      statusFilter && ["pending", "approved", "rejected"].includes(statusFilter)
        ? all.filter((r) => r.status === statusFilter)
        : all;

    return NextResponse.json({ counts, reviews: filtered });
  } catch (error) {
    console.error("[admin reviews GET]", error);
    return NextResponse.json(
      { error: "Unable to load client reviews." },
      { status: 500 }
    );
  }
}
