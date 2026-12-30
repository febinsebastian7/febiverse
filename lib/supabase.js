/**
 * Server-only Supabase REST & Storage client (zero extra dependencies).
 *
 * Uses SUPABASE_SERVICE_ROLE_KEY strictly on the server so private submission
 * tables and resume PDFs remain inaccessible to browsers and anonymous users.
 */

if (typeof window !== "undefined") {
  throw new Error("lib/supabase.js must never be imported in client components.");
}

const DEFAULT_RESUME_BUCKET = "resumes";

export function isSupabaseConfigured() {
  const url = String(process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  return Boolean(url && key);
}

export function isProductionRuntime() {
  return process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
}

export function assertSupabaseConfiguredForProduction() {
  if (isSupabaseConfigured()) return;
  if (!isProductionRuntime()) return;
  throw new Error(
    "Missing Supabase configuration in production: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your environment variables."
  );
}

export function getResumeBucket() {
  return String(process.env.SUPABASE_RESUME_BUCKET || DEFAULT_RESUME_BUCKET).trim() || DEFAULT_RESUME_BUCKET;
}

function getBaseConfig() {
  const url = String(process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !serviceKey) {
    throw new Error("Supabase is not configured (missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY).");
  }
  return { url, serviceKey };
}

function buildHeaders(serviceKey, extra = {}) {
  return {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    ...extra,
  };
}

async function parseError(res, context) {
  let detail = "";
  try {
    const text = await res.text();
    detail = text.slice(0, 400);
  } catch {
    detail = res.statusText || "Unknown error";
  }
  const hint = detail.includes("PGRST205")
    ? " — Apply supabase/migrations/001_initial_schema.sql in the Supabase SQL Editor for the project in NEXT_PUBLIC_SUPABASE_URL, then run: notify pgrst, 'reload schema';"
    : "";
  const err = new Error(`Supabase ${context} failed (${res.status}): ${detail}${hint}`);
  err.status = res.status;
  return err;
}

export async function sbSelect(table, query = "") {
  const { url, serviceKey } = getBaseConfig();
  const qs = query ? `?${query}` : "";
  const res = await fetch(`${url}/rest/v1/${encodeURIComponent(table)}${qs}`, {
    method: "GET",
    headers: buildHeaders(serviceKey, {
      Accept: "application/json",
      "Accept-Profile": "public",
    }),
    cache: "no-store",
  });
  if (!res.ok) throw await parseError(res, `SELECT ${table}`);
  return res.json();
}

export async function sbInsert(table, payload, { returnRepresentation = true } = {}) {
  const { url, serviceKey } = getBaseConfig();
  const res = await fetch(`${url}/rest/v1/${encodeURIComponent(table)}`, {
    method: "POST",
    headers: buildHeaders(serviceKey, {
      "Content-Type": "application/json",
      "Content-Profile": "public",
      Accept: "application/json",
      Prefer: returnRepresentation ? "return=representation" : "return=minimal",
    }),
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  if (!res.ok) throw await parseError(res, `INSERT ${table}`);
  if (!returnRepresentation) return null;
  return res.json();
}

export async function sbUpsert(table, payload, onConflict = "id") {
  const { url, serviceKey } = getBaseConfig();
  const qs = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : "";
  const res = await fetch(`${url}/rest/v1/${encodeURIComponent(table)}${qs}`, {
    method: "POST",
    headers: buildHeaders(serviceKey, {
      "Content-Type": "application/json",
      "Content-Profile": "public",
      Accept: "application/json",
      Prefer: "resolution=merge-duplicates,return=representation",
    }),
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  if (!res.ok) throw await parseError(res, `UPSERT ${table}`);
  return res.json();
}

export async function sbUpdate(table, matchQuery, patch) {
  const { url, serviceKey } = getBaseConfig();
  const res = await fetch(`${url}/rest/v1/${encodeURIComponent(table)}?${matchQuery}`, {
    method: "PATCH",
    headers: buildHeaders(serviceKey, {
      "Content-Type": "application/json",
      "Content-Profile": "public",
      Accept: "application/json",
      Prefer: "return=representation",
    }),
    body: JSON.stringify(patch),
    cache: "no-store",
  });
  if (!res.ok) throw await parseError(res, `UPDATE ${table}`);
  return res.json();
}

export async function sbDelete(table, matchQuery) {
  const { url, serviceKey } = getBaseConfig();
  const res = await fetch(`${url}/rest/v1/${encodeURIComponent(table)}?${matchQuery}`, {
    method: "DELETE",
    headers: buildHeaders(serviceKey, {
      "Content-Profile": "public",
      Accept: "application/json",
      Prefer: "return=representation",
    }),
    cache: "no-store",
  });
  if (!res.ok) throw await parseError(res, `DELETE ${table}`);
  return res.json();
}

/* ==================== PRIVATE STORAGE (RESUMES) ==================== */

export async function sbUploadResume(storagePath, buffer, contentType = "application/pdf") {
  const { url, serviceKey } = getBaseConfig();
  const bucket = getResumeBucket();
  const safePath = String(storagePath).replace(/^\/+/, "");
  const res = await fetch(
    `${url}/storage/v1/object/${encodeURIComponent(bucket)}/${safePath
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`,
    {
      method: "POST",
      headers: buildHeaders(serviceKey, {
        "Content-Type": contentType,
        "x-upsert": "true",
      }),
      body: buffer,
      cache: "no-store",
    }
  );
  if (!res.ok) throw await parseError(res, `STORAGE UPLOAD ${bucket}/${safePath}`);
  return safePath;
}

export async function sbDownloadResume(storagePath) {
  const { url, serviceKey } = getBaseConfig();
  const bucket = getResumeBucket();
  const safePath = String(storagePath).replace(/^\/+/, "");
  const res = await fetch(
    `${url}/storage/v1/object/${encodeURIComponent(bucket)}/${safePath
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`,
    {
      method: "GET",
      headers: buildHeaders(serviceKey),
      cache: "no-store",
    }
  );
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) throw await parseError(res, `STORAGE DOWNLOAD ${bucket}/${safePath}`);
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export async function sbDeleteResume(storagePath) {
  const { url, serviceKey } = getBaseConfig();
  const bucket = getResumeBucket();
  const safePath = String(storagePath).replace(/^\/+/, "");
  const res = await fetch(
    `${url}/storage/v1/object/${encodeURIComponent(bucket)}/${safePath
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`,
    {
      method: "DELETE",
      headers: buildHeaders(serviceKey),
      cache: "no-store",
    }
  );
  if (!res.ok && res.status !== 404) {
    console.error(`[supabase] Resume delete failed (${res.status}) for ${safePath}`);
  }
}
