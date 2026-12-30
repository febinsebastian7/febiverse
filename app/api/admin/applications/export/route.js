import { NextResponse } from "next/server";
import { requireAdminAuth, unauthorizedResponse } from "../../../../../lib/auth";
import { readAllApplications } from "../../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function escapeCsvCell(value) {
  let str = String(value ?? "");
  // Prevent CSV formula injection in Excel/Sheets
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export async function GET(request) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const { searchParams } = new URL(request.url);
    const position = (searchParams.get("position") || "").trim();
    const status = (searchParams.get("status") || "").trim().toLowerCase();
    const includeArchived = searchParams.get("archived") === "true";

    const records = await readAllApplications();
    const filtered = records.filter((r) => {
      if (!includeArchived && r.archived) return false;
      if (position && r.position !== position) return false;
      if (status && String(r.status || "").toLowerCase() !== status) return false;
      return true;
    });

    const headers = [
      "ID",
      "Full Name",
      "Email",
      "Phone",
      "Location",
      "Current Status",
      "College/Institution",
      "Position",
      "Area of Interest",
      "Skills",
      "Portfolio",
      "LinkedIn",
      "GitHub",
      "Motivation",
      "Application Status",
      "Archived",
      "Submitted At",
      "Last Reviewed At",
      "Resume File",
      "Internal Notes",
    ];

    const rows = filtered.map((r) => [
      r.id,
      r.fullName,
      r.email,
      r.phone,
      r.location,
      r.currentStatus,
      r.institution,
      r.positionTitle || r.position,
      r.areaOfInterest,
      r.skills,
      r.portfolioUrl,
      r.linkedinUrl,
      r.githubUrl,
      r.motivation,
      r.status,
      r.archived ? "Yes" : "No",
      r.submittedAt,
      r.lastReviewedAt || "",
      r.resume?.originalName || "",
      r.notes || "",
    ]);

    const csv = [headers, ...rows]
      .map((line) => line.map(escapeCsvCell).join(","))
      .join("\r\n");

    const filename = `febiverse-applications-${new Date().toISOString().slice(0, 10)}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[admin applications export GET]", error);
    return NextResponse.json(
      { error: "Unable to export applications." },
      { status: 500 }
    );
  }
}
