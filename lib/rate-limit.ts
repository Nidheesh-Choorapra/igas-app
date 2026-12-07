import { HttpError } from "@/lib/http";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

function bucket(key: string, windowMs: number) {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    const fresh = { count: 0, resetAt: now + windowMs };
    buckets.set(key, fresh);
    return fresh;
  }
  return current;
}

export function assertRateLimit(key: string, limit: number, windowMs: number, message: string) {
  const current = bucket(key, windowMs);
  if (current.count >= limit) throw new HttpError(429, message);
  current.count += 1;
}

export function ensureUnderLimit(key: string, limit: number, windowMs: number, message: string) {
  const current = bucket(key, windowMs);
  if (current.count >= limit) throw new HttpError(429, message);
}

export function clientIp(headerValue: string | null): string {
  if (!headerValue) return "unknown";
  return headerValue.split(",")[0]?.trim() || "unknown";
}
