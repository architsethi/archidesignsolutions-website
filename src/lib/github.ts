import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * The repo is the content store.
 *
 * Site content (content/site-data.json) and uploaded images (public/media/…)
 * are committed to GitHub; Vercel redeploys on each content commit. Nothing is
 * read from a metered store while visitors browse, so traffic cannot exhaust a
 * quota and take the site down (which is what happened with Vercel Blob).
 *
 * Needs GITHUB_CONTENT_TOKEN: a fine-grained token with "Contents: read and
 * write" on this one repository. Without it, production refuses to write; in
 * local dev the same calls read and write the working tree instead.
 */
const REPO = process.env.GITHUB_CONTENT_REPO || "architsethi/archidesignsolutions-website";
const BRANCH = process.env.GITHUB_CONTENT_BRANCH || "master";
const API = `https://api.github.com/repos/${REPO}/contents/`;

const token = () => process.env.GITHUB_CONTENT_TOKEN || "";
const localFilesMode = () => !token() && process.env.NODE_ENV !== "production";

export class ContentStoreError extends Error {
  constructor(message: string, public status = 500) {
    super(message);
  }
}

function headers(accept = "application/vnd.github+json") {
  return {
    Accept: accept,
    Authorization: `Bearer ${token()}`,
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

function apiUrl(filePath: string) {
  return API + filePath.split("/").map(encodeURIComponent).join("/");
}

function requireToken() {
  if (!token()) {
    throw new ContentStoreError(
      "GITHUB_CONTENT_TOKEN is not configured on the server. Add it in Vercel → Settings → Environment Variables.",
      503
    );
  }
}

/** Current blob sha of a file on the branch, or null if it does not exist. */
async function getSha(filePath: string): Promise<string | null> {
  // The "object" media type returns metadata for files of any size.
  const res = await fetch(`${apiUrl(filePath)}?ref=${BRANCH}`, {
    headers: headers("application/vnd.github.object+json"),
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new ContentStoreError(`GitHub read failed (${res.status})`, 502);
  const json = (await res.json()) as { sha?: string };
  return json.sha || null;
}

/** Latest committed bytes of a file, or null if it does not exist. */
export async function readRepoFile(filePath: string): Promise<Buffer | null> {
  if (localFilesMode()) {
    try {
      return await fs.readFile(path.join(process.cwd(), filePath));
    } catch {
      return null;
    }
  }
  requireToken();
  const res = await fetch(`${apiUrl(filePath)}?ref=${BRANCH}`, {
    headers: headers("application/vnd.github.raw+json"),
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new ContentStoreError(`GitHub read failed (${res.status})`, 502);
  return Buffer.from(await res.arrayBuffer());
}

/** Text of a file plus the sha needed to update it safely. */
export async function readRepoText(
  filePath: string
): Promise<{ text: string; sha: string | null } | null> {
  if (localFilesMode()) {
    const buf = await readRepoFile(filePath);
    return buf ? { text: buf.toString("utf8"), sha: null } : null;
  }
  requireToken();
  const sha = await getSha(filePath);
  if (!sha) return null;
  const buf = await readRepoFile(filePath);
  return buf ? { text: buf.toString("utf8"), sha } : null;
}

/**
 * Commit a file. Pass the sha read earlier when updating: GitHub then rejects
 * the write with 409 if someone else changed the file in between, instead of
 * silently overwriting their edit.
 */
export async function writeRepoFile(
  filePath: string,
  content: Buffer,
  message: string,
  sha?: string | null
): Promise<void> {
  if (localFilesMode()) {
    const full = path.join(process.cwd(), filePath);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, content);
    return;
  }
  requireToken();
  const res = await fetch(apiUrl(filePath), {
    method: "PUT",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      branch: BRANCH,
      content: content.toString("base64"),
      ...(sha ? { sha } : {}),
    }),
    cache: "no-store",
  });
  if (res.status === 409 || res.status === 422) {
    throw new ContentStoreError("The content changed while saving. Reload and try again.", 409);
  }
  if (!res.ok) throw new ContentStoreError(`GitHub write failed (${res.status})`, 502);
}
