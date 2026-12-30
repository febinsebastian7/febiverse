import { NextResponse } from "next/server";
import { requireAdminAuth, unauthorizedResponse } from "../../../../lib/auth";
import {
  getActivityLog,
  getAllEnquiries,
  getAllOpportunities,
  readAllApplications,
  toPublicAdminRecord,
} from "../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const [applications, opportunities, enquiries, activity] = await Promise.all([
      readAllApplications(),
      getAllOpportunities(),
      getAllEnquiries(),
      getActivityLog(20),
    ]);

    const activeApps = applications.filter((a) => !a.archived);

    const statusCounts = {
      new: 0,
      reviewing: 0,
      shortlisted: 0,
      interview: 0,
      accepted: 0,
      rejected: 0,
    };
    const byPositionMap = new Map();
    const dailyMap = new Map();

    // Seed last 14 days for real time-series chart
    const today = new Date();
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, 0);
    }

    for (const app of activeApps) {
      const st = String(app.status || "new").toLowerCase();
      if (statusCounts[st] !== undefined) statusCounts[st] += 1;

      const posLabel = app.positionTitle || app.position || "Other";
      byPositionMap.set(posLabel, (byPositionMap.get(posLabel) || 0) + 1);

      const dateKey = String(app.submittedAt || "").slice(0, 10);
      if (dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, dailyMap.get(dateKey) + 1);
      }
    }

    const applicationsByPosition = Array.from(byPositionMap.entries()).map(
      ([position, count]) => ({ position, count })
    );

    const applicationsOverTime = Array.from(dailyMap.entries()).map(
      ([date, count]) => ({
        date,
        label: date.slice(5),
        count,
      })
    );

    const activeOpportunities = opportunities.filter(
      (o) => o.published && o.acceptingApplications && !o.filled
    ).length;

    return NextResponse.json({
      kpis: {
        totalApplications: activeApps.length,
        newApplications: statusCounts.new,
        reviewingApplications: statusCounts.reviewing,
        shortlistedApplications: statusCounts.shortlisted,
        activeOpportunities,
        totalEnquiries: enquiries.length,
        newEnquiries: enquiries.filter((e) => e.status === "new").length,
      },
      statusDistribution: Object.entries(statusCounts).map(([status, count]) => ({
        status,
        count,
      })),
      applicationsByPosition,
      applicationsOverTime,
      recentApplications: activeApps.slice(0, 5).map(toPublicAdminRecord),
      recentEnquiries: enquiries.slice(0, 5),
      activity,
    });
  } catch (error) {
    console.error("[admin overview GET]", error);
    return NextResponse.json(
      { error: "Unable to load dashboard overview." },
      { status: 500 }
    );
  }
}
