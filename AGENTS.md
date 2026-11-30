<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Project rules

- Read `README.md` first: the repo is the content store (`content/site-data.json`,
  `public/media/`). There is no database and no Vercel Blob.
- A push to `master` deploys to production. `npm run build` must pass first.
- Commits whose subject starts with `media:` are not built (`vercel.json`). Do not use
  that prefix for anything except image-only commits.
- Never commit visitor enquiries or other personal data into `content/`.
- Do not change the home page (`src/app/page.tsx`) without the owner's permission.
  The desktop layout is frozen; mobile changes must not break it.
- The admin section's address is in `src/lib/adminPath.ts`, not `/admin`. Never reference
  it from public pages or components, `robots.ts` or the sitemap: that would publish it.
