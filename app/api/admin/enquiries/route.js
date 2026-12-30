import { NextResponse } from "next/server";
import { requireAdminAuth, unauthorizedResponse } from "../../../../lib/auth";
import { getAllEnquiries } from "../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const { searchParams } = new URL(request.url);
    const status = (searchParams.get("status") || "").trim().toLowerCase();
    const search = (searchParams.get("search") || "").trim().toLowerCase();

    const all = await getAllEnquiries();
    const filtered = all.filter((item) => {
      if (status && String(item.status).toLowerCase() !== status) return false;
      if (search) {
        const hay = [
          item.id,
          item.name,
          item.email,
          item.company,
          item.service,
          item.message,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    return NextResponse.json({ count: filtered.length, enquiries: filtered });
  } catch (error) {
    console.error("[admin enquiries GET]", error);
    return NextResponse.json(
      { error: "Unable to load enquiries." },
      { status: 500 }
    );
  }
}
