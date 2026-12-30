const buckets = new Map();

/**
 * Lightweight sliding-window rate limiter keyed by IP + scope.
 * Note: In multi-instance serverless deployments, pair with Redis/Upstash for global limits.
 */
export function checkRateLimit(request, scope, { max = 10, windowMs = 60_000 } = {}) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  const key = `${scope}:${ip}`;
  const now = Date.now();

  const recent = (buckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= max) {
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000));
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  buckets.set(key, recent);

  if (buckets.size > 2000) {
    for (const [entryKey, times] of buckets.entries()) {
      const alive = times.filter((ts) => now - ts < windowMs);
      if (alive.length === 0) buckets.delete(entryKey);
      else buckets.set(entryKey, alive);
    }
  }

  return { allowed: true };
}
