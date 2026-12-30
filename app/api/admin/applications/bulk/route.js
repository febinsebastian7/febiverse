import { NextResponse } from "next/server";
import { requireAdminAuth, unauthorizedResponse } from "../../../../../lib/auth";
import {
  bulkUpdateApplications,
  isAllowedWorkflowStatus,
} from "../../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request) {
  const auth = requireAdminAuth(request);
  if (!auth.authorized) return unauthorizedResponse(auth);

  try {
    const body = await request.json();
    const ids = Array.isArray(body?.ids)
      ? body.ids.map((id) => String(id || "").trim()).filter(Boolean)
      : [];

    if (ids.length === 0) {
      return NextResponse.json(
        { error: "Select at least one application." },
        { status: 400 }
      );
    }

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

    if (typeof body.archived === "boolean") {
      updates.archived = body.archived;
    }

    if (!updates.status && typeof updates.archived !== "boolean") {
      return NextResponse.json(
        { error: "Provide status or archived value to update." },
        { status: 400 }
      );
    }

    const updated = await bulkUpdateApplications(
      ids,
      updates,
      auth.user?.name || "Admin"
    );

    return NextResponse.json({ count: updated.length, applications: updated });
  } catch (error) {
    console.error("[admin applications bulk PATCH]", error);
    return NextResponse.json(
      { error: "Unable to complete bulk update." },
      { status: 500 }
    );
  }
}
