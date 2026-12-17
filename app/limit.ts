import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
// Per warm instance, in addition to the provider's OTP limits.
const buckets = new Map<string, { until: number; n: number }>();
export async function limited(
  scope: string,
  max: number,
  ms: number,
  identity?: string,
) {
  const h = await headers();
  const source =
    identity ||
    h.get("x-vercel-forwarded-for") ||
    h.get("x-forwarded-for")?.split(",")[0] ||
    "local";
  const key = createHash("sha256")
    .update(scope + ":" + source)
    .digest("hex");
  const now = Date.now();
  const b = buckets.get(key);
  if (b && b.until > now) return ++b.n > max;
  if (buckets.size >= 4096) {
    for (const [k, v] of buckets) if (v.until <= now) buckets.delete(k);
    if (buckets.size >= 4096) return true;
  }
  buckets.set(key, { until: now + ms, n: 1 });
  return false;
}
