import { NextResponse } from "next/server";
import { requireAdminAuth, unauthorizedResponse } from "../../../../../lib/auth";
import {
  deleteOpportunityById,
  updateOpportunityById,
} from "../../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request, context) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const { id } = await context.params;
    const body = await request.json();
    const updated = await updateOpportunityById(
      id,
      body,
      auth.user?.name || "Admin"
    );
    if (!updated) {
      return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
    }
    return NextResponse.json({ opportunity: updated });
  } catch (error) {
    console.error("[admin opportunities/:id PATCH]", error);
    return NextResponse.json(
      { error: "Unable to update opportunity." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, context) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const { id } = await context.params;
    const removed = await deleteOpportunityById(id, auth.user?.name || "Admin");
    if (!removed) {
      return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, id: removed.id });
  } catch (error) {
    console.error("[admin opportunities/:id DELETE]", error);
    return NextResponse.json(
      { error: "Unable to delete opportunity." },
      { status: 500 }
    );
  }
}
