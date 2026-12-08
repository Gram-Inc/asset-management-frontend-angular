#!/usr/bin/env node
// Builds src/assets/icons/lucide.svg with only the Lucide icons referenced as "lucide:<name>" in src/.
// Run after adding a new icon: node scripts/build-lucide-sprite.cjs
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const iconDir = path.join(root, "node_modules/lucide-static/icons");
const outFile = path.join(root, "src/assets/icons/lucide.svg");

// Icons resolved at runtime from data (not visible as string literals in templates).
const always = [
  "file", "file-text", "file-spreadsheet", "file-image", "file-archive", "triangle-alert", "circle-alert",
  "circle-check", "info", "x", "check", "inbox", "search", "bell", "sun", "moon", "monitor", "volume-2", "volume-x",
];

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(html|ts)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const names = new Set(always);
for (const file of walk(path.join(root, "src"), [])) {
  const text = fs.readFileSync(file, "utf8");
  for (const match of text.matchAll(/lucide:([a-z0-9-]+)/g)) names.add(match[1]);
}

const missing = [];
const symbols = [...names].sort().map((name) => {
  const file = path.join(iconDir, `${name}.svg`);
  if (!fs.existsSync(file)) {
    missing.push(name);
    return "";
  }
  const body = fs
    .readFileSync(file, "utf8")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^[\s\S]*?<svg[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "")
    .replace(/\s*\n\s*/g, "");
  return `<svg id="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
});

fs.writeFileSync(outFile, `<svg xmlns="http://www.w3.org/2000/svg"><defs>${symbols.join("")}</defs></svg>\n`);
console.log(`lucide sprite: ${names.size - missing.length} icons -> ${path.relative(root, outFile)}`);
if (missing.length) {
  console.error(`Unknown lucide icons: ${missing.join(", ")}`);
  process.exitCode = 1;
}
