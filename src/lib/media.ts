import manifest from "./media-manifest.json";

/**
 * Serve public imagery from the deployment instead of Vercel Blob.
 *
 * Why: on the Hobby plan Blob allows 10,000 simple operations (every CDN cache
 * miss on a blob URL), 2,000 advanced operations and 10 GB of transfer a month,
 * and once any of them is exceeded the whole store is blocked for 30 days. When
 * blocked, every blob URL returns 403, so the entire site loses its imagery.
 * Visitor and crawler traffic should not be able to cause that.
 *
 * Every image mirrored into public/media (the same paths as in Blob) is
 * rewritten to /media/<path>, which Vercel serves as a static file and costs no
 * Blob operations or Blob transfer. Anything not yet mirrored, such as a fresh
 * admin upload, keeps its Blob URL until it is copied in and redeployed.
 */
const BLOB_BASE = "https://yxn3us72dwnk0m94.public.blob.vercel-storage.com/";
const local = new Set<string>(manifest as string[]);
const BLOB_URL = /https:\/\/yxn3us72dwnk0m94\.public\.blob\.vercel-storage\.com\/[^\s"'()<>]+/g;

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export function localMedia(url: string): string {
  if (!url.startsWith(BLOB_BASE)) return url;
  const [pathPart] = url.slice(BLOB_BASE.length).split(/[?#]/);
  const path = safeDecode(pathPart);
  if (!local.has(path)) return url;
  return "/media/" + path.split("/").map(encodeURIComponent).join("/");
}

/** Rewrites blob URLs anywhere inside a value, including inside markdown text. */
export function localizeMedia<T>(value: T): T {
  if (typeof value === "string") {
    return value.replace(BLOB_URL, (m) => localMedia(m)) as T;
  }
  if (Array.isArray(value)) return value.map((v) => localizeMedia(v)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = localizeMedia(v);
    return out as T;
  }
  return value;
}
