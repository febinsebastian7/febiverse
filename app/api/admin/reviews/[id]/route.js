import { NextResponse } from "next/server";
import { requireAdminAuth, unauthorizedResponse } from "../../../../../lib/auth";
import {
  deleteReviewById,
  isAllowedReviewStatus,
  updateReviewStatusById,
} from "../../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request, context) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const { id } = await context.params;
    const body = await request.json();
    const nextStatus = String(body?.status || "").trim().toLowerCase();

    if (!isAllowedReviewStatus(nextStatus)) {
      return NextResponse.json(
        { error: "Invalid review status." },
        { status: 400 }
      );
    }

    const updated = await updateReviewStatusById(
      id,
      nextStatus,
      auth.user?.name || "Admin"
    );
    if (!updated) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }

    return NextResponse.json({ review: updated });
  } catch (error) {
    console.error("[admin reviews/:id PATCH]", error);
    return NextResponse.json(
      { error: "Unable to update review status." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, context) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const { id } = await context.params;
    const removed = await deleteReviewById(id, auth.user?.name || "Admin");
    if (!removed) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, id: removed.id });
  } catch (error) {
    console.error("[admin reviews/:id DELETE]", error);
    return NextResponse.json(
      { error: "Unable to delete review." },
      { status: 500 }
    );
  }
}
