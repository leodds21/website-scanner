import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const kv = vi.hoisted(() => ({ redis: null as null | { set: ReturnType<typeof vi.fn>; get: ReturnType<typeof vi.fn> } }));
vi.mock("@/lib/kv", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/kv")>()),
  get redis() {
    return kv.redis;
  },
}));

import { GET } from "./route";

const request = (token?: string) =>
  new Request("https://scan.lsdias.dev/api/health", token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);

beforeEach(() => {
  vi.stubEnv("HEALTH_TOKEN", "secret");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  kv.redis = null;
});

describe("GET /api/health", () => {
  it("refuses a request without the token, or with a wrong one", async () => {
    expect((await GET(request())).status).toBe(401);
    expect((await GET(request("wrong"))).status).toBe(401);
  });

  it("refuses every token when HEALTH_TOKEN is unset", async () => {
    vi.stubEnv("HEALTH_TOKEN", "");
    expect((await GET(request("secret"))).status).toBe(401);
  });

  it("reports Redis as not configured instead of passing on the memory fallback", async () => {
    const response = await GET(request("secret"));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ redis: "not-configured" });
  });

  it("writes and reads back a key, with a TTL", async () => {
    const store = new Map<string, unknown>();
    kv.redis = {
      set: vi.fn(async (key: string, value: unknown) => store.set(key, value)),
      get: vi.fn(async (key: string) => store.get(key)),
    };
    const response = await GET(request("secret"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ redis: "ok" });
    expect(kv.redis.set).toHaveBeenCalledWith("health:ping", expect.any(String), { ex: 7 * 24 * 60 * 60 });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("fails on a read-only token, which refuses the write", async () => {
    kv.redis = {
      set: vi.fn().mockRejectedValue(new Error("NOPERM this user has no permissions to run the 'set' command")),
      get: vi.fn(),
    };
    const response = await GET(request("secret"));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ redis: "error" });
    expect(console.error).toHaveBeenCalledWith("health: Redis check failed:", expect.stringContaining("NOPERM"));
  });

  it("fails when Redis can't be reached", async () => {
    kv.redis = { set: vi.fn().mockRejectedValue(new TypeError("fetch failed")), get: vi.fn() };
    expect((await GET(request("secret"))).status).toBe(503);
  });
});
