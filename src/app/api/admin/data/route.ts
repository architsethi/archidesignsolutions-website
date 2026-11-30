import { NextRequest, NextResponse } from "next/server";
import { getSiteData, getSiteDataForPages, updateSiteData, type SiteData } from "@/lib/data";
import { ContentStoreError } from "@/lib/github";

export const dynamic = "force-dynamic";

function isAuthed(req: NextRequest) {
  return req.headers.get("x-admin-password") === process.env.ADMIN_PASSWORD;
}

// The same URL answers differently for the admin panel and for visitors, so it
// must never be cached by a shared cache.
const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

/**
 * GET is intentionally open: the public pages read their content from here.
 * Visitors get the copy compiled into the deployment (no external call). The
 * admin panel gets the latest commit, so an editor sees a save straight away
 * while the public site is still redeploying.
 */
export async function GET(req: NextRequest) {
  if (isAuthed(req)) return NextResponse.json(await getSiteData(), { headers: NO_STORE });

  const publicData: Partial<SiteData> = { ...(await getSiteDataForPages()) };
  delete publicData.contactSubmissions;
  return NextResponse.json(publicData, { headers: NO_STORE });
}

export async function PUT(req: NextRequest) {
  if (!isAuthed(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();

  try {
    // Reads the latest commit, merges this section in, and commits. A failed
    // read aborts the save rather than merging into stale content.
    await updateSiteData(body);
  } catch (err) {
    const status = err instanceof ContentStoreError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Save failed";
    console.error("PUT /api/admin/data: save failed:", message);
    // 503 is what the admin panel reports as "storage unreachable, nothing changed".
    return NextResponse.json({ error: message }, { status: status === 409 ? 409 : 503 });
  }
  return NextResponse.json({ success: true });
}
