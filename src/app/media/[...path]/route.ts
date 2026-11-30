import { NextRequest, NextResponse } from "next/server";
import { readRepoFile } from "@/lib/github";

/**
 * Bridge for images uploaded since the last deployment.
 *
 * Every image under public/media is a static file and never reaches this
 * route. A fresh admin upload is already committed to the repo but not yet in
 * the running deployment, so its /media/... URL would 404 for the minute or
 * two until the next deploy. This serves it from the repo in the meantime.
 */
const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  svg: "image/svg+xml",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const ext = (path[path.length - 1] || "").split(".").pop()?.toLowerCase() || "";
  const type = TYPES[ext];
  // Only image files, and no path tricks: this reads from the repo with a token.
  if (!type || path.some((part) => part === ".." || part === "." || part.includes("\\"))) {
    return new NextResponse("Not found", { status: 404 });
  }

  // Admin uploads are named "<upload time in ms>-<name>". Only a recent upload
  // can be missing from the deployment, so anything else is a plain 404 and
  // never costs a GitHub API call (which crawlers probing /media could
  // otherwise use up, blocking admin saves).
  const stamp = Number((/^(\d{13})-/.exec(path[path.length - 1]) || [])[1]);
  const age = Date.now() - stamp;
  if (!stamp || age < -60_000 || age > 7 * 24 * 60 * 60 * 1000) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const file = await readRepoFile(`public/media/${path.join("/")}`);
    if (!file) return new NextResponse("Not found", { status: 404 });
    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": type,
        // Short: the static file takes over after the next deployment.
        "Cache-Control": "public, max-age=60",
        "X-Content-Type-Options": "nosniff",
        ...(ext === "svg" ? { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" } : {}),
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
