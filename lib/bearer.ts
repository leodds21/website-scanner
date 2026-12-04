import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * Checks an `Authorization: Bearer` header against a secret. A token that's
 * present but wrong is "invalid", and with the secret unset every token is.
 */
export function bearerAccess(request: Request, expected: string | undefined): "none" | "valid" | "invalid" {
  const header = request.headers.get("authorization");
  if (header === null) return "none";
  const given = header.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!expected || !given) return "invalid";
  // Equal-length digests, so the comparison takes the same time for any input.
  return timingSafeEqual(digest(given), digest(expected)) ? "valid" : "invalid";
}
