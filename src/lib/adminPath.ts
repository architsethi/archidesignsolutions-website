/**
 * Address of the admin section. It is deliberately not "/admin": automated
 * scanners probe that path constantly. The password is still what protects the
 * panel; this only keeps the login page out of their way.
 *
 * To change it: rename the folder src/app/<this value>, update this constant,
 * the X-Robots-Tag rule in next.config.ts, and ADMIN_SEGMENT_HASH in
 * src/components/ShellWrapper.tsx (run: node scripts/admin-hash.mjs <new-value>).
 *
 * Import this only from files inside the admin folder. Public pages must not
 * reference it, or the address ends up in the JavaScript every visitor loads.
 */
export const ADMIN_BASE = "/desk-s5g7c2g9n";
