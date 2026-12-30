import { NextResponse } from "next/server";
import {
  getAdminSessionFromRequest,
  getAuthConfigStatus,
} from "../../../../../lib/auth";
import { getStorageBackendInfo } from "../../../../../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const config = getAuthConfigStatus();
  const session = getAdminSessionFromRequest(request);

  if (!session) {
    return NextResponse.json({
      authenticated: false,
      configured: config.configured,
      config,
    });
  }

  return NextResponse.json({
    authenticated: true,
    configured: config.configured,
    config,
    system: getStorageBackendInfo(),
    user: {
      username: session.username,
      name: session.name,
      role: session.role,
      exp: session.exp,
    },
  });
}
