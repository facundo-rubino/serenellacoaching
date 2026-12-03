// Fails when a file or folder under the checked roots is not kebab-case (spec 008).
// Next.js route segments like (public) and [slug] are allowed.
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";

const roots = ["src/features", "src/shared", "src/app/(public)"];
const kebab = /^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+)*$/;
const segment = /^(\([a-z0-9-]+\)|\[[a-z0-9-]+\]|\[\.\.\.[a-z0-9-]+\])$/i;

const bad = [];

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!kebab.test(entry.name) && !(entry.isDirectory() && segment.test(entry.name))) {
      bad.push(relative(process.cwd(), join(dir, entry.name)));
    }
    if (entry.isDirectory()) walk(join(dir, entry.name));
  }
}

roots.forEach(walk);

if (bad.length > 0) {
  console.error("Use kebab-case names (e.g. contact-section.tsx):");
  bad.forEach((path) => console.error(`- ${path}`));
  process.exit(1);
}
