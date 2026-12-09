// Regenerates src/lib/site-config.generated.json from safe-youtube.config.jsonc.
// Run after editing the allowlist / settings in safe-youtube.config.jsonc:
//   npm run generate:config
// The generated JSON is bundled into the Cloudflare Worker build, because
// the .jsonc file itself cannot be read from disk at runtime on Workers.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import JSON5 from "json5";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = path.join(root, "safe-youtube.config.jsonc");
const targetPath = path.join(root, "src", "lib", "site-config.generated.json");

const raw = await readFile(sourcePath, "utf8");
const parsed = JSON5.parse(raw);
const output = {
  _generatedFrom:
    "safe-youtube.config.jsonc — generated file, do not edit by hand. Run `npm run generate:config` after editing safe-youtube.config.jsonc.",
  ...parsed,
};

await writeFile(targetPath, `${JSON.stringify(output, null, 2)}\n`, "utf8");
console.log(`Wrote ${targetPath}`);
