import { NextResponse } from "next/server";
import { requireAdminAuth, unauthorizedResponse } from "../../../../../lib/auth";
import { sendApplicationStatusEmail } from "../../../../../lib/email";
import {
  deleteApplicationById,
  findApplicationById,
  isAllowedWorkflowStatus,
  toPublicAdminRecord,
  updateApplicationById,
} from "../../../../../lib/store";
import { getApplicationStatusMeta } from "../../../../site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request, context) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const { id } = await context.params;
    const record = await findApplicationById(id);
    if (!record) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }
    return NextResponse.json({ application: toPublicAdminRecord(record) });
  } catch (error) {
    console.error("[admin applications/:id GET]", error);
    return NextResponse.json({ error: "Unable to load application." }, { status: 500 });
  }
}

export async function PATCH(request, context) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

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
      updates.markReviewed = true;
    }

    if (typeof body.statusNote === "string") {
      updates.statusNote = body.statusNote.trim().slice(0, 400);
    }

    if (body.notes !== undefined) {
      updates.notes = String(body.notes);
      updates.markReviewed = true;
    }

    if (typeof body.archived === "boolean") {
      updates.archived = body.archived;
    }

    if (body.markReviewed === true) {
      updates.markReviewed = true;
    }

    const currentBefore = updates.status ? await findApplicationById(id) : null;

    const updated = await updateApplicationById(
      id,
      updates,
      auth.user?.name || "Admin"
    );
    if (!updated) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }

    // Send applicant status-change email non-blockingly (zero internal notes)
    if (
      updates.status &&
      currentBefore &&
      currentBefore.status !== updated.status
    ) {
      const meta = getApplicationStatusMeta(updated.status);
      sendApplicationStatusEmail(updated, {
        statusLabel: meta.label,
        statusDescription: meta.description,
        updatedAt: updated.updatedAt,
      }).catch((err) => {
        console.error("[admin applications/:id PATCH status email]", err);
      });
    }

    return NextResponse.json({ application: updated });
  } catch (error) {
    console.error("[admin applications/:id PATCH]", error);
    return NextResponse.json({ error: "Unable to update application." }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const { id } = await context.params;
    const removed = await deleteApplicationById(
      id,
      { deleteResume: true },
      auth.user?.name || "Admin"
    );
    if (!removed) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, id: removed.id });
  } catch (error) {
    console.error("[admin applications/:id DELETE]", error);
    return NextResponse.json({ error: "Unable to delete application." }, { status: 500 });
  }
}
