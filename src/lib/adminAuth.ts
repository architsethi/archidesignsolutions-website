import { createHash, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

const digest = (s: string) => createHash("sha256").update(s).digest();

/**
 * True when the request carries the admin password. Compared in constant time
 * so response timing does not reveal how much of a guess was right, and never
 * true when ADMIN_PASSWORD is unset (an empty header would otherwise match).
 */
export function isAdminRequest(req: NextRequest): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  const given = req.headers.get("x-admin-password");
  if (!expected || !given) return false;
  return timingSafeEqual(digest(given), digest(expected));
}
