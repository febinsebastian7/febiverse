import { NextResponse } from "next/server";
import {
  findApplicationById,
  readResumeBuffer,
  requireAdminAuth,
  sanitizeFilename,
} from "../../../../../lib/applications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request, context) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.message }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const record = await findApplicationById(id);
    if (!record) {
      return NextResponse.json(
        { error: "Application not found." },
        { status: 404 }
      );
    }

    const buffer = await readResumeBuffer(record);
    if (!buffer) {
      return NextResponse.json(
        { error: "Resume file not found." },
        { status: 404 }
      );
    }

    const filename = sanitizeFilename(record.resume?.originalName || `${id}.pdf`);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[applications/:id/resume GET]", error);
    return NextResponse.json(
      { error: "Unable to retrieve resume." },
      { status: 500 }
    );
  }
}
