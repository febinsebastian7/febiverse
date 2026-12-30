import crypto from "crypto";
import { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "fbv_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

function getSessionSecret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_API_KEY || "";
}

export function isAdminAuthConfigured() {
  const username = (process.env.ADMIN_USERNAME || "").trim();
  const hasPassword = Boolean(
    (process.env.ADMIN_PASSWORD_HASH || "").trim() ||
      (process.env.ADMIN_PASSWORD || "").trim()
  );
  const hasSecret = Boolean(getSessionSecret().trim());
  return Boolean(username && hasPassword && hasSecret);
}

export function getAuthConfigStatus() {
  return {
    configured: isAdminAuthConfigured(),
    hasAdminUsername: Boolean((process.env.ADMIN_USERNAME || "").trim()),
    hasPasswordHash: Boolean((process.env.ADMIN_PASSWORD_HASH || "").trim()),
    hasPasswordPlain: Boolean((process.env.ADMIN_PASSWORD || "").trim()),
    hasSessionSecret: Boolean(getSessionSecret().trim()),
    hasApiKey: Boolean((process.env.ADMIN_API_KEY || "").trim()),
  };
}

/**
 * Generates a salted scrypt hash in format: scrypt$<saltHex>$<hashHex>
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPasswordAgainstHash(password, storedHash) {
  if (!storedHash || typeof storedHash !== "string") return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hashHex] = parts;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hashHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function verifyAdminCredentials(username, password) {
  if (!isAdminAuthConfigured()) {
    return {
      ok: false,
      status: 503,
      message:
        "Administrator authentication is not configured. Add ADMIN_USERNAME, ADMIN_PASSWORD_HASH (or ADMIN_PASSWORD), and ADMIN_SESSION_SECRET to .env.local.",
    };
  }

  const expectedUsername = (process.env.ADMIN_USERNAME || "").trim().toLowerCase();
  const providedUsername = String(username || "").trim().toLowerCase();

  const userBufA = Buffer.from(expectedUsername, "utf8");
  const userBufB = Buffer.from(providedUsername, "utf8");
  const usernameMatch =
    userBufA.length === userBufB.length &&
    crypto.timingSafeEqual(userBufA, userBufB);

  let passwordMatch = false;
  const passwordHash = (process.env.ADMIN_PASSWORD_HASH || "").trim();
  const plainPassword = (process.env.ADMIN_PASSWORD || "").trim();

  if (passwordHash) {
    passwordMatch = verifyPasswordAgainstHash(password, passwordHash);
  } else if (plainPassword) {
    const passBufA = Buffer.from(plainPassword, "utf8");
    const passBufB = Buffer.from(String(password || ""), "utf8");
    passwordMatch =
      passBufA.length === passBufB.length &&
      crypto.timingSafeEqual(passBufA, passBufB);
  }

  if (!usernameMatch || !passwordMatch) {
    return {
      ok: false,
      status: 401,
      message: "Invalid administrator username or password.",
    };
  }

  return {
    ok: true,
    user: {
      username: expectedUsername,
      name: process.env.ADMIN_NAME || "Febin Sebastian",
      role: "Administrator",
    },
  };
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input) {
  const padded = String(input)
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(String(input).length / 4) * 4, "=");
  return Buffer.from(padded, "base64").toString("utf8");
}

function signToken(payloadBase64, secret) {
  return crypto
    .createHmac("sha256", secret)
    .update(payloadBase64)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function createSessionToken(user) {
  const secret = getSessionSecret();
  if (!secret) throw new Error("Missing ADMIN_SESSION_SECRET");

  const now = Math.floor(Date.now() / 1000);
  const payload = {
    username: user.username,
    name: user.name,
    role: user.role,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const signature = signToken(payloadB64, secret);
  return `${payloadB64}.${signature}`;
}

export function verifySessionToken(token) {
  const secret = getSessionSecret();
  if (!secret || !token || typeof token !== "string") return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;

  const expectedSig = signToken(payloadB64, secret);
  const bufA = Buffer.from(sig, "utf8");
  const bufB = Buffer.from(expectedSig, "utf8");
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(payloadB64));
    const now = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp <= now) return null;
    return payload;
  } catch {
    return null;
  }
}

export function setSessionCookie(response, token) {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}

export function clearSessionCookie(response) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export function getAdminSessionFromRequest(request) {
  const cookie = request.cookies?.get?.(SESSION_COOKIE_NAME);
  if (cookie?.value) {
    const session = verifySessionToken(cookie.value);
    if (session) return session;
  }

  // Fallback for standard Cookie header parsing
  const cookieHeader = request.headers?.get?.("cookie") || "";
  if (cookieHeader) {
    const parts = cookieHeader.split(";").map((c) => c.trim());
    const match = parts.find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));
    if (match) {
      const value = decodeURIComponent(match.slice(SESSION_COOKIE_NAME.length + 1));
      const session = verifySessionToken(value);
      if (session) return session;
    }
  }

  return null;
}

/**
 * Authorizes either a valid signed admin session cookie OR a matching ADMIN_API_KEY header.
 */
export function requireAdminAuth(request) {
  const session = getAdminSessionFromRequest(request);
  if (session) {
    return {
      authorized: true,
      mode: "session",
      user: { username: session.username, name: session.name, role: session.role },
    };
  }

  const configuredKey = (process.env.ADMIN_API_KEY || "").trim();
  const authHeader = request.headers.get("authorization") || "";
  const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const providedKey =
    bearerToken || (request.headers.get("x-admin-api-key") || "").trim();

  if (configuredKey && providedKey) {
    const expectedBuf = Buffer.from(configuredKey, "utf8");
    const providedBuf = Buffer.from(providedKey, "utf8");
    if (
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      return {
        authorized: true,
        mode: "api_key",
        user: { username: "api-key", name: "API Client", role: "Administrator" },
      };
    }
  }

  if (!isAdminAuthConfigured() && !configuredKey) {
    return {
      authorized: false,
      status: 503,
      message: "Administrator authentication is not configured.",
    };
  }

  return {
    authorized: false,
    status: 401,
    message: "Authentication required.",
  };
}

export function unauthorizedResponse(auth) {
  return NextResponse.json({ error: auth.message }, { status: auth.status });
}
