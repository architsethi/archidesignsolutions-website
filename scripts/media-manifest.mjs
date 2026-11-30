// Lists every file under public/media into src/lib/media-manifest.json.
// Runs before every build (npm "prebuild"), so the manifest always matches
// what the deployment actually ships. See src/lib/media.ts for why.
import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = join(process.cwd(), "public", "media");
const files = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else files.push(relative(root, full).split(sep).join("/"));
  }
}

walk(root);
files.sort();
writeFileSync(
  join(process.cwd(), "src", "lib", "media-manifest.json"),
  JSON.stringify(files, null, 0) + "\n"
);
console.log(`media-manifest: ${files.length} files`);
