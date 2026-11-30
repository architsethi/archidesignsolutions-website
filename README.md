# ArchiDesignSolutions website

The public site for ArchiDesignSolutions at [archidesignsolutions.com](https://archidesignsolutions.com).
Next.js 16, React 19, TypeScript, CSS Modules. Hosted on Vercel; a push to `master`
deploys to production.

```bash
npm run dev      # http://localhost:3000
npm run build    # must pass before pushing
```

## How content works

The repo is the content store. Nothing is read from a database or storage service
while visitors browse.

| What | Where |
|---|---|
| All site content (projects, blog, gallery, team, testimonials, contact details) | `content/site-data.json` |
| All imagery | `public/media/`, served at `/media/...` |
| Data layer | `src/lib/data.ts` |
| GitHub commit helper | `src/lib/github.ts` |

**Admin panel.** Its address is not `/admin`; it is the value of `ADMIN_BASE` in
`src/lib/adminPath.ts` (that file explains how to change it). It must never appear in
`robots.txt`, the sitemap, or any file a public page imports. Saving commits `content/site-data.json` to `master`
through the GitHub API, and Vercel redeploys. The panel reads the latest commit, so
an editor sees a save at once; the public site follows in one to two minutes.

**Image uploads.** The admin panel commits each image to `public/media/<folder>/`.
The commit subject starts with `media:`, which `vercel.json` tells Vercel not to
build. The content save that follows triggers the deployment that ships both. Until
then `src/app/media/[...path]/route.ts` serves the new image from the repo so
previews work.

**Contact form.** Each enquiry is emailed through Resend. Nothing is stored.

## Environment variables (Vercel)

| Variable | Needed for | Notes |
|---|---|---|
| `ADMIN_PASSWORD` | Admin panel login | |
| `GITHUB_CONTENT_TOKEN` | Admin saves and uploads | Fine-grained token, this repo only, "Contents: read and write" |
| `RESEND_API_KEY` | Contact form | |
| `CONTACT_TO_EMAIL` | Contact form (optional) | Comma separated; defaults to the first email in the site's contact details |
| `CONTACT_FROM_EMAIL` | Contact form (optional) | Must be a sender Resend allows for the account |

In local development without `GITHUB_CONTENT_TOKEN`, admin saves and uploads write
to the working tree instead of GitHub.

## Limits worth knowing

- Vercel Hobby allows 100 deployments a day. Every commit counts, including skipped
  `media:` commits.
- Uploads pass through a Vercel function, so one image must stay under about 4 MB.
  Resize large renders before uploading.
- Vercel Blob is no longer used. It was blocked twice in 2026 for exceeding Hobby
  limits, which took the site's images and content offline.

## Editing content by hand

Edit `content/site-data.json`, put any new images under `public/media/`, run
`npm run build`, commit and push. See `../docs/adding-project-images.md` in the
workspace for the project workflow.
