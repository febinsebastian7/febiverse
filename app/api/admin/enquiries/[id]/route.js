import { NextResponse } from "next/server";
import { requireAdminAuth, unauthorizedResponse } from "../../../../../lib/auth";
import {
  ENQUIRY_STATUSES,
  deleteEnquiryById,
  updateEnquiryById,
} from "../../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request, context) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const { id } = await context.params;
    const body = await request.json();
    const updates = {};

    if (body.status !== undefined) {
      const next = String(body.status).trim().toLowerCase();
      if (!ENQUIRY_STATUSES.includes(next)) {
        return NextResponse.json(
          { error: "Invalid enquiry status." },
          { status: 400 }
        );
      }
      updates.status = next;
    }

    if (body.notes !== undefined) {
      updates.notes = String(body.notes);
    }

    const updated = await updateEnquiryById(
      id,
      updates,
      auth.user?.name || "Admin"
    );
    if (!updated) {
      return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    }
    return NextResponse.json({ enquiry: updated });
  } catch (error) {
    console.error("[admin enquiries/:id PATCH]", error);
    return NextResponse.json(
      { error: "Unable to update enquiry." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, context) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const { id } = await context.params;
    const removed = await deleteEnquiryById(id, auth.user?.name || "Admin");
    if (!removed) {
      return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, id: removed.id });
  } catch (error) {
    console.error("[admin enquiries/:id DELETE]", error);
    return NextResponse.json(
      { error: "Unable to delete enquiry." },
      { status: 500 }
    );
  }
}
