// Fails the build if the extension (everything in dist/) is 1 MB or larger.
// Runs automatically after `npm run build` (npm "postbuild").
import { readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const LIMIT = 1_000_000; // bytes: strictly less than 1 MB
const dist = new URL("../dist", import.meta.url).pathname;

if (!existsSync(dist)) {
  console.error("dist/ not found. Run the build first.");
  process.exit(1);
}

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else files.push({ file: relative(dist, path), bytes: statSync(path).size });
  }
})(dist);

const total = files.reduce((sum, f) => sum + f.bytes, 0);
const kb = (n) => `${(n / 1000).toFixed(1)} KB`;

files.sort((a, b) => b.bytes - a.bytes).slice(0, 6).forEach((f) => console.log(`  ${kb(f.bytes).padStart(10)}  ${f.file}`));
console.log(`  ${kb(total).padStart(10)}  total (${((total / LIMIT) * 100).toFixed(0)}% of the 1 MB limit)`);

if (total >= LIMIT) {
  console.error(`\nExtension is ${kb(total)}; it must stay under 1 MB. Remove or shrink assets before releasing.`);
  process.exit(1);
}
