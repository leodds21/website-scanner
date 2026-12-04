import { NextResponse } from "next/server";
import { bearerAccess } from "@/lib/bearer";
import { redis, redisError } from "@/lib/kv";

// Called once a day by .github/workflows/health.yml. Upstash archives a free
// database after a stretch without requests, which a quiet portfolio site
// reaches; the write counts as activity. A failure fails that workflow, and
// GitHub emails about it, instead of the in-memory fallback hiding it.
const KEY = "health:ping";
const TTL_SECONDS = 7 * 24 * 60 * 60;

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  if (bearerAccess(request, process.env.HEALTH_TOKEN) !== "valid") {
    return NextResponse.json({ code: "unauthorized" }, { status: 401, headers: NO_STORE });
  }
  if (!redis) return NextResponse.json({ redis: "not-configured" }, { status: 503, headers: NO_STORE });

  const stamp = new Date().toISOString();
  try {
    // A write, not just a read: a read-only token still answers reads.
    await redis.set(KEY, stamp, { ex: TTL_SECONDS });
    if ((await redis.get(KEY)) !== stamp) throw new Error("read back a different value");
    return NextResponse.json({ redis: "ok" }, { headers: NO_STORE });
  } catch (error) {
    console.error("health: Redis check failed:", redisError(error));
    return NextResponse.json({ redis: "error" }, { status: 503, headers: NO_STORE });
  }
}
