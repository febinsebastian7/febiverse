import { NextResponse } from "next/server";
import { requireAdminAuth, unauthorizedResponse } from "../../../../lib/auth";
import { readAllApplications, toPublicAdminRecord } from "../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const { searchParams } = new URL(request.url);
    const position = (searchParams.get("position") || "").trim();
    const status = (searchParams.get("status") || "").trim().toLowerCase();
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const fromDate = (searchParams.get("from") || "").trim();
    const toDate = (searchParams.get("to") || "").trim();
    const archivedParam = (searchParams.get("archived") || "false").trim().toLowerCase();
    const sort = (searchParams.get("sort") || "newest").trim().toLowerCase();

    const records = await readAllApplications();

    const filtered = records.filter((record) => {
      if (archivedParam === "true" && !record.archived) return false;
      if (archivedParam === "false" && record.archived) return false;

      if (position && record.position !== position) return false;
      if (status && String(record.status || "").toLowerCase() !== status) return false;

      const submittedDate = String(record.submittedAt || "").slice(0, 10);
      if (fromDate && submittedDate < fromDate) return false;
      if (toDate && submittedDate > toDate) return false;

      if (search) {
        const haystack = [
          record.id,
          record.fullName,
          record.email,
          record.phone,
          record.location,
          record.skills,
          record.areaOfInterest,
          record.institution,
          record.positionTitle,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      const ta = new Date(a.submittedAt || 0).getTime();
      const tb = new Date(b.submittedAt || 0).getTime();
      return sort === "oldest" ? ta - tb : tb - ta;
    });

    return NextResponse.json({
      count: filtered.length,
      applications: filtered.map(toPublicAdminRecord),
    });
  } catch (error) {
    console.error("[admin applications GET]", error);
    return NextResponse.json(
      { error: "Unable to load applications." },
      { status: 500 }
    );
  }
}
