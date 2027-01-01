import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { writeBrandIcons } from "./brandIcons.ts";
import { fileIconPackageDirectory, writeFileIcons } from "./fileIcons.ts";
import { buildPhraseTemplate, forgejoWordingTemplate, readPhrases } from "./phrases.ts";

const root = process.cwd();
const output = join(root, "dist", "forgejo");
const templates = join(output, "templates");
const css = join(output, "public", "assets", "css");
const js = join(output, "public", "assets", "js");
const img = join(output, "public", "assets", "img");

rmSync(output, { recursive: true, force: true });
mkdirSync(templates, { recursive: true });
mkdirSync(css, { recursive: true });
mkdirSync(js, { recursive: true });

cpSync(join(root, "templates"), templates, { recursive: true });

const copyTemplates = (source: string, target: string): void => {
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const sourcePath = join(source, entry.name);
    const targetPath = join(target, entry.name);
    if (entry.isDirectory()) copyTemplates(sourcePath, targetPath);
    else if (entry.name.endsWith(".tmpl")) {
      mkdirSync(target, { recursive: true });
      cpSync(sourcePath, targetPath);
    }
  }
};
copyTemplates(join(root, "components"), join(templates, "components"));

// The template theme/phrase: Forgejo's wording in the templates pack, and GitHub's from the theme's phrases in the
// optional add-on, which admins extract over the pack; see scripts/phrases.ts.
mkdirSync(join(templates, "theme"), { recursive: true });
writeFileSync(join(templates, "theme", "phrase.tmpl"), forgejoWordingTemplate);
const githubWording = join(root, "dist", "github-wording", "templates", "theme");
rmSync(join(root, "dist", "github-wording"), { recursive: true, force: true });
mkdirSync(githubWording, { recursive: true });
writeFileSync(join(githubWording, "phrase.tmpl"), buildPhraseTemplate(readPhrases(join(root, "locales"))));

// Optional Primer-styled Forgejo site icons, packaged separately so template updates never overwrite custom logos.
const githubIcons = join(root, "dist", "github-icons");
rmSync(githubIcons, { recursive: true, force: true });
writeBrandIcons(join(root, "public", "brand-icons"), join(githubIcons, "public", "assets", "img"));

for (const directory of readdirSync(join(root, "components"))) {
  const source = join(root, "components", directory);
  for (const component of readdirSync(source, { withFileTypes: true })) {
    if (!component.isDirectory()) continue;
    const componentDirectory = join(source, component.name);
    const target = join(css, "components", directory, component.name);
    mkdirSync(target, { recursive: true });
    for (const file of readdirSync(componentDirectory)) {
      if (file.endsWith(".css")) cpSync(join(componentDirectory, file), join(target, file));
      if (file.endsWith(".js"))
        cpSync(join(componentDirectory, file), join(js, "components", directory, component.name, file));
    }
  }
}

for (const file of readdirSync(join(root, "styles", "pages"))) {
  if (file.endsWith(".css")) cpSync(join(root, "styles", "pages", file), join(css, "components", "pages", file));
}
for (const file of readdirSync(join(root, "public"))) {
  if (file.endsWith(".css")) cpSync(join(root, "public", file), join(css, file));
}
for (const file of readdirSync(join(root, "public", "assets", "js"))) {
  cpSync(join(root, "public", "assets", "js", file), join(js, file));
}

// The optional file icons: the mapping module beside the component's scripts, so the asset links below version it,
// and the icons in a folder of their own; see scripts/fileIcons.ts.
writeFileIcons(
  fileIconPackageDirectory(root),
  join(js, "components", "repository", "file-icon", "mapping.js"),
  join(img, "file-icons")
);
const contentVersion = (...files: string[]): string => {
  const hash = createHash("sha256");
  for (const file of files) hash.update(readFileSync(file));
  return hash.digest("hex").slice(0, 10);
};

// Forgejo lets browsers cache theme files for hours. The auto themes import their light and dark files by a
// fixed path, so version each import with the content of the file it loads.
const dist = join(root, "dist");
const themeFiles = readdirSync(dist)
  .filter(file => /^theme-.+\.css$/.test(file))
  .sort();
for (const file of themeFiles) {
  const source = readFileSync(join(dist, file), "utf-8");
  const stamped = source.replace(
    /@import "\.\/(theme-[^"?]+\.css)(?:\?v=[0-9a-f]+)?"/g,
    (_match, imported: string) => `@import "./${imported}?v=${contentVersion(join(dist, imported))}"`
  );
  if (stamped !== source) writeFileSync(join(dist, file), stamped);
}
for (const file of themeFiles) cpSync(join(dist, file), join(css, file));

// Forgejo links the selected theme with its own release as the only version. The theme's head_style override
// gets the version of all theme files appended, so an updated theme is fetched instead of served from cache.
const headStyle = join(templates, "base", "head_style.tmpl");
const themeVersion = contentVersion(...themeFiles.map(file => join(dist, file)));
const themeLink = /(css\/theme-\{\{[^"]+\}\}\.css\?v=\{\{AssetVersion\}\})"/;
const headStyleSource = readFileSync(headStyle, "utf-8");
if (!themeLink.test(headStyleSource)) throw new Error(`No theme stylesheet link to version in ${headStyle}`);
writeFileSync(headStyle, headStyleSource.replace(themeLink, `$1-${themeVersion}"`));

// Forgejo serves custom assets with a long max-age and the templates link them by a fixed path, so a browser
// keeps running the previous build's scripts against the new markup. Stamp each link with its content hash.
const assets = join(output, "public", "assets");
const stampAssetLinks = (directory: string): void => {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) stampAssetLinks(path);
    else if (entry.name.endsWith(".tmpl")) {
      const source = readFileSync(path, "utf-8");
      // Links that already carry a version, such as Forgejo's own stylesheet, are left alone.
      const stamped = source.replace(
        /\{\{AssetUrlPrefix\}\}\/((?:css|js)\/[^"'?\s]+\.(?:css|js))(?!\?)/g,
        (link, asset) => `${link}?v=${contentVersion(join(assets, asset))}`
      );
      if (stamped !== source) writeFileSync(path, stamped);
    }
  }
};
stampAssetLinks(templates);

// The footer credits the theme with its version: the release tag in the release build, otherwise the nearest tag as
// git describes it, such as 1.4.0-3-g54b4d73 for a build three commits after 1.4.0.
const describeVersion = (): string => {
  try {
    return execFileSync("git", ["describe", "--tags", "--match", "[0-9]*", "--always", "--dirty"], {
      cwd: root,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "dev";
  }
};
const releaseVersion = (process.env.THEME_VERSION?.trim() || describeVersion()).replace(/^v/, "");
if (!/^[\w.+-]+$/.test(releaseVersion)) throw new Error(`Unexpected theme version: ${releaseVersion}`);
const footer = join(templates, "base", "footer_content.tmpl");
const versionVariable = /\{\{\$themeVersion := "[^"]*"\}\}/;
const footerSource = readFileSync(footer, "utf-8");
if (!versionVariable.test(footerSource)) throw new Error(`No theme version to stamp in ${footer}`);
writeFileSync(
  footer,
  footerSource.replace(versionVariable, () => `{{$themeVersion := "${releaseVersion}"}}`)
);
