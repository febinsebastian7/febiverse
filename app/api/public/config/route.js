import { NextResponse } from "next/server";
import { getPublishedOpportunities, getSiteSettings } from "../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [settings, opportunities] = await Promise.all([
      getSiteSettings(),
      getPublishedOpportunities(),
    ]);
    return NextResponse.json({ settings, opportunities });
  } catch (error) {
    console.error("[public config GET]", error);
    return NextResponse.json(
      { error: "Unable to load site configuration." },
      { status: 500 }
    );
  }
}
