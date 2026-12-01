import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchUpstream, parseForgejoVersion } from "./templateDrift";
import { pkg } from "./utils";

/**
 * Checks that Forgejo can escape the built templates, as `bun check:templates` after `bun bundle`.
 *
 * Forgejo renders templates with Go's html/template, which escapes a template once for each context it is called from
 * and fails the whole page when one cannot be escaped. That only shows on the rendered page, so this runs Go's own
 * escaper (scripts/template-escape) over the pinned Forgejo's templates with the templates pack on top, and again with
 * the GitHub wording add-on on top of that, and fails on any escaping error the theme adds. It needs Go.
 */
const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(rootDir, "dist");
const packs = [
  ["templates pack", [join(dist, "forgejo", "templates")]],
  ["with the GitHub wording add-on", [join(dist, "forgejo", "templates"), join(dist, "github-wording", "templates")]],
] as const;

for (const [, layers] of packs)
  for (const layer of layers) if (!existsSync(layer)) throw new Error(`Missing ${layer}; run bun bundle first.`);

const upstream = join(fetchUpstream(parseForgejoVersion(pkg.forgejo)), "templates");
let failed = false;
for (const [name, layers] of packs) {
  const result = spawnSync("go", ["run", ".", upstream, ...layers], {
    cwd: join(rootDir, "scripts", "template-escape"),
    encoding: "utf8",
  });
  if (result.error) throw result.error;
  if (result.status === 0) {
    console.log(`Forgejo ${pkg.forgejo} escapes every template: ${name}.`);
    continue;
  }
  failed = true;
  console.error(`Escaping errors in the ${name}:\n${result.stdout}${result.stderr}`);
}
if (failed) process.exit(1);
