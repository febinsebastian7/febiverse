import { NextResponse } from "next/server";
import {
  findApplicationById,
  isAllowedWorkflowStatus,
  requireAdminAuth,
  toPublicAdminRecord,
  updateApplicationById,
} from "../../../../lib/applications";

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
    return NextResponse.json({ application: toPublicAdminRecord(record) });
  } catch (error) {
    console.error("[applications/:id GET]", error);
    return NextResponse.json(
      { error: "Unable to fetch application." },
      { status: 500 }
    );
  }
}

export async function PATCH(request, context) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.message }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();

    const updates = {};
    if (body.status !== undefined) {
      const nextStatus = String(body.status).trim().toLowerCase();
      if (!isAllowedWorkflowStatus(nextStatus)) {
        return NextResponse.json(
          { error: "Invalid application status." },
          { status: 400 }
        );
      }
      updates.status = nextStatus;
    }

    if (body.notes !== undefined) {
      updates.notes = String(body.notes);
    }

    if (!updates.status && updates.notes === undefined) {
      return NextResponse.json(
        { error: "Provide status or notes to update." },
        { status: 400 }
      );
    }

    const updated = await updateApplicationById(id, updates);
    if (!updated) {
      return NextResponse.json(
        { error: "Application not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ application: updated });
  } catch (error) {
    console.error("[applications/:id PATCH]", error);
    return NextResponse.json(
      { error: "Unable to update application." },
      { status: 500 }
    );
  }
}
