import { NextRequest, NextResponse } from "next/server";
import { writeRepoFile, ContentStoreError } from "@/lib/github";

/**
 * Admin image upload. The file is committed to public/media/<folder>/ in the
 * repo and is served from /media/<folder>/<name>, a plain static file once the
 * next deployment is out. Until then src/app/media/[...path]/route.ts serves
 * it from the repo, so the admin preview works straight away.
 *
 * The commit subject starts with "media:" so vercel.json skips the build: an
 * upload alone changes nothing visible. The content save that follows it
 * triggers the deployment that ships both.
 */
export async function POST(req: NextRequest) {
  const password = req.headers.get("x-admin-password");
  if (password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const rawFolder = (formData.get("folder") as string) || "uploads";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files can be uploaded" }, { status: 400 });
    }

    // Folder and name become a repo path: allow only plain path characters.
    const folder =
      rawFolder
        .split("/")
        .map((part) => part.replace(/[^a-zA-Z0-9_-]/g, ""))
        .filter(Boolean)
        .join("/") || "uploads";
    const name = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^[-.]+/, "") || "image";
    const relative = `${folder}/${Date.now()}-${name}`;

    await writeRepoFile(
      `public/media/${relative}`,
      Buffer.from(await file.arrayBuffer()),
      `media: add ${relative}`
    );

    return NextResponse.json({ url: `/media/${relative}` });
  } catch (err: unknown) {
    const status = err instanceof ContentStoreError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Upload failed";
    console.error("Upload error:", message);
    return NextResponse.json({ error: message }, { status });
  }
}
