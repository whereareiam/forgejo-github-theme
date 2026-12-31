/*!
 * Copyright (c) https://github.com/lutinglt
 *
 * See the NOTICE file distributed with this work for additional
 * information regarding copyright ownership.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { transform } from "lightningcss";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "dist");
const PREFIX = "theme-github-";

// ============================================================================
// #4: 构建产物基本验证
// ============================================================================

/** 从 theme.config.ts 推导的预期主题文件名 */
const EXPECTED_THEME_FILES = [
  // default
  `${PREFIX}dark.css`,
  `${PREFIX}light.css`,
  `${PREFIX}soft-dark.css`,
  `${PREFIX}auto.css`,
  // colorblind
  `${PREFIX}colorblind-dark.css`,
  `${PREFIX}colorblind-light.css`,
  `${PREFIX}colorblind-auto.css`,
  // tritanopia
  `${PREFIX}tritanopia-dark.css`,
  `${PREFIX}tritanopia-light.css`,
  `${PREFIX}tritanopia-auto.css`,
  // pink
  `${PREFIX}pink-dark.css`,
  `${PREFIX}pink-light.css`,
  `${PREFIX}pink-soft-dark.css`,
  `${PREFIX}pink-auto.css`,
  // gitea
  `${PREFIX}gitea-dark.css`,
  `${PREFIX}gitea-light.css`,
  `${PREFIX}gitea-auto.css`,
  // catppuccin
  `${PREFIX}catppuccin-mocha.css`,
  `${PREFIX}catppuccin-latte.css`,
  `${PREFIX}catppuccin-frappe.css`,
  `${PREFIX}catppuccin-macchiato.css`,
  `${PREFIX}catppuccin-auto.css`,
  // high contrast
  `${PREFIX}high-contrast-dark.css`,
  `${PREFIX}high-contrast-light.css`,
  `${PREFIX}high-contrast-soft-dark.css`,
  `${PREFIX}high-contrast-auto.css`,
  // high contrast colorblind
  `${PREFIX}high-contrast-colorblind-dark.css`,
  `${PREFIX}high-contrast-colorblind-light.css`,
  `${PREFIX}high-contrast-colorblind-auto.css`,
  // high contrast tritanopia
  `${PREFIX}high-contrast-tritanopia-dark.css`,
  `${PREFIX}high-contrast-tritanopia-light.css`,
  `${PREFIX}high-contrast-tritanopia-auto.css`,
];

/** auto 主题文件名列表 */
const AUTO_THEME_FILES = EXPECTED_THEME_FILES.filter(f => f.includes("-auto-") || f.endsWith("-auto.css"));

/** 非 auto 主题文件名列表 */
const SOLID_THEME_FILES = EXPECTED_THEME_FILES.filter(f => !AUTO_THEME_FILES.includes(f));

describe("构建产物基本验证", () => {
  // 确保有构建产物
  try {
    const hasCss = fs.existsSync(DIST_DIR) && fs.readdirSync(DIST_DIR).some(f => f.endsWith(".css"));
    if (!hasCss) {
      execSync("bun run bundle", { cwd: ROOT_DIR, stdio: "pipe" });
    }
  } catch {
    execSync("bun run bundle", { cwd: ROOT_DIR, stdio: "pipe" });
  }

  it("dist 目录存在且包含主题文件", () => {
    expect(fs.existsSync(DIST_DIR)).toBe(true);
    const files = fs.readdirSync(DIST_DIR).filter(f => f.endsWith(".css"));
    expect(files.length, "dist 目录中应有 CSS 主题文件").toBeGreaterThan(0);
  });

  it("所有预期主题文件都存在", () => {
    const actualFiles = new Set(fs.readdirSync(DIST_DIR).filter(f => f.endsWith(".css")));
    for (const expected of EXPECTED_THEME_FILES) {
      expect(actualFiles.has(expected), `缺少预期主题文件: ${expected}`).toBe(true);
    }
  });

  it("无多余主题文件", () => {
    const actualFiles = fs.readdirSync(DIST_DIR).filter(f => f.endsWith(".css"));
    const expectedSet = new Set(EXPECTED_THEME_FILES);
    const extra = actualFiles.filter(f => !expectedSet.has(f));
    expect(extra, `存在多余主题文件: ${extra.join(", ")}`).toEqual([]);
  });
});

it("scopes the repository file grid to the optional div template", () => {
  const css = fs.readFileSync(path.join(DIST_DIR, "theme-github-light.css"), "utf-8");
  const gridSelectors = [...css.matchAll(/([^{}]*#repo-files-table)\{([^{}]*)\}/g)]
    .filter(([, , declarations]) => /\b(?:display:grid|grid-template-columns:)/.test(declarations))
    .map(([, selector]) => selector.trim());
  expect(gridSelectors).toEqual(["div#repo-files-table", "div#repo-files-table"]);
});

it("widens the file list's age column for languages with longer dates (#371)", () => {
  const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}dark.css`), "utf-8");
  expect(css).toMatch(
    /div#repo-files-table\{[^}]*grid-template-columns:minmax\(0,40%\) minmax\(0,1fr\) minmax\(136px,max-content\)/
  );
});

it("sets each property once per rule in the themes", () => {
  // A property set twice in one rule only ever shows its last value; the first one is dead weight in every theme.
  const themes = fs.readdirSync(DIST_DIR).filter(name => name.startsWith("theme-") && name.endsWith(".css"));
  const repeated: string[] = [];
  for (const theme of themes) {
    transform({
      filename: theme,
      code: fs.readFileSync(path.join(DIST_DIR, theme)),
      visitor: {
        Rule: {
          style(rule) {
            const seen = new Set<string>();
            for (const declaration of rule.value.declarations?.declarations ?? []) {
              const property =
                declaration.property === "unparsed"
                  ? declaration.value.propertyId.property
                  : declaration.property === "custom"
                    ? declaration.value.name
                    : declaration.property;
              if (seen.has(property) && !property.startsWith("--")) {
                repeated.push(`${theme}: ${property} in ${JSON.stringify(rule.value.selectors)}`);
              }
              seen.add(property);
            }
          },
        },
      },
    });
  }
  expect(repeated).toEqual([]);
});

it("keeps the run's job list scrollable with GitHub's row spacing", () => {
  const theme = fs.readFileSync(path.join(DIST_DIR, "theme-github-light.css"), "utf-8");
  // Forgejo's own list has an 8px gap; the theme sheet owns the rows for both installs.
  expect(theme).toContain(
    ".action-view-left{min-width:224px;max-width:18vw;margin-right:28px;& .job-brief-list{gap:0}"
  );
  // A 20px line and 6px padding make GitHub's 32px row, held 8px in from both sides of the sidebar.
  const row = theme.match(/\.job-brief-item\.job-brief-item\{([^{}]*)/)?.[1].split(";");
  expect(row).toEqual(expect.arrayContaining(["line-height:20px", "padding:6px 8px", "margin:0 8px"]));
  const templates = fs.readFileSync(path.join(ROOT_DIR, "public", "actions-run.css"), "utf-8");
  const rowSpacing = [...templates.matchAll(/([^{};]*\.job-brief-item[^{};]*)\{([^{}]*)\}/g)]
    .filter(([, , declarations]) => /\b(?:margin|padding|min-height)\s*:/.test(declarations))
    .map(([, selector]) => selector.trim());
  expect(rowSpacing).toEqual([]);
  // The sidebar starts 8px out so its dividers span 8px past the rows, as on GitHub.
  const sidebar = templates.match(/\.action-view-left\.action-view-left\.action-view-left \{([^{}]*)\}/)?.[1];
  expect(sidebar).toMatch(/\bmargin: 0 0 0 -8px;/);
  // Forgejo scrolls the sticky sidebar with overflow-block: auto when the jobs exceed the viewport.
  expect(sidebar).not.toMatch(/\boverflow(?:-block|-y)?\s*:/);
  expect(sidebar).toContain("max-height: calc(100dvh - 12px);");
  // The "Run details" divider keeps GitHub's 8px under the last job, like the one above the first,
  // and its heading lines up with the rows' text.
  const details = templates.match(/\.actions-details-heading \{([^{}]*)\}/)?.[1];
  expect(details).toMatch(/\bmargin: 8px 0 6px;/);
  expect(details).toMatch(/\bpadding: 14px 16px 0;/);
});

it("ships component stylesheets unchanged with valid CSS and a template reference", () => {
  const templates = fs
    .readdirSync(path.join(ROOT_DIR, "templates"), { recursive: true })
    .filter(file => String(file).endsWith(".tmpl"))
    .map(file => fs.readFileSync(path.join(ROOT_DIR, "templates", String(file)), "utf-8"))
    .join("\n");
  // [source in the repository, path under css/ in the Forgejo tree]
  const sources = [
    ...fs
      .readdirSync(path.join(ROOT_DIR, "public"))
      .filter(name => name.endsWith(".css"))
      .map(name => [`public/${name}`, name]),
    ...fs
      .readdirSync(path.join(ROOT_DIR, "components"), { recursive: true })
      .filter(file => String(file).endsWith(".css"))
      .map(file => [`components/${String(file)}`, `components/${String(file)}`]),
    ...fs
      .readdirSync(path.join(ROOT_DIR, "styles", "pages"))
      .filter(name => name.endsWith(".css"))
      .map(name => [`styles/pages/${name}`, `components/pages/${name}`]),
  ];
  const output = path.join(DIST_DIR, "forgejo", "public", "assets", "css");
  for (const [source, asset] of sources) {
    const code = fs.readFileSync(path.join(output, asset));
    const original = fs.readFileSync(path.join(ROOT_DIR, source));
    expect(code.equals(original), `changed component asset: ${asset}`).toBe(true);
    expect(() => transform({ code, filename: asset })).not.toThrow();
    expect(templates).toContain(`/css/${asset}`);
  }
});

it("links every page stylesheet from the component assets", () => {
  // The bundle ships every styles/pages stylesheet; this link is the only place a new one has to be added.
  const assets = fs.readFileSync(path.join(ROOT_DIR, "templates", "base", "component_assets.tmpl"), "utf-8");
  const pages = fs.readdirSync(path.join(ROOT_DIR, "styles", "pages")).filter(name => name.endsWith(".css"));
  expect(pages.length).toBeGreaterThan(0);
  for (const page of pages) {
    expect(assets, `unlinked page stylesheet: ${page}`).toContain(
      `<link rel="stylesheet" href="{{AssetUrlPrefix}}/css/components/pages/${page}">`
    );
  }
});

/**
 * The classes that scope the theme's rules for markup only the template pack renders, by the template stylesheet that
 * holds those rules. Installs with only the theme stylesheets never render this markup, so its rules do not belong in
 * the size-limited theme files.
 */
const TEMPLATE_ONLY_SCOPES: Record<string, string[]> = {
  "issue-conversation.css": ["github-conversation", "github-issue-conversation", "own-conversation"],
  "pull-review.css": ["github-pull-review", "theme-review-form"],
  "commit.css": [
    "commit-page",
    "commit-sign-badge",
    "gitea-github-theme-commit",
    "gitea-github-theme-commit-sign-badge",
    "gitea-github-theme-templates-commits-list",
  ],
  "repository.css": [
    "gitea-github-theme-templates",
    "repo-code-dropdown",
    "repo-about-modal-overlay",
    "repo-latest-commit-row",
  ],
  "issue-new.css": ["github-issue-new", "theme-issue-form", "theme-issue-choose"],
};

// A class inside :not() only excludes the template markup. Copy the intervening spans once, even when a
// minified theme has hundreds of exclusions with nested selectors.
function withoutNegations(css: string): string {
  const spans: string[] = [];
  let cursor = 0;
  for (let start = css.indexOf(":not("); start !== -1; start = css.indexOf(":not(", cursor)) {
    spans.push(css.slice(cursor, start));
    cursor = start + ":not(".length;
    let depth = 1;
    while (cursor < css.length && depth > 0) {
      if (css[cursor] === "(") depth++;
      if (css[cursor] === ")") depth--;
      cursor++;
    }
  }
  spans.push(css.slice(cursor));
  return spans.join("");
}

it("keeps selectors around adjacent and nested exclusions", () => {
  expect(withoutNegations(".a:not(:is(.b,.c)):not(.d) .e,.f:not(.g:has(.h)) .i{}")).toBe(".a .e,.f .i{}");
});

it("keeps rules for template-only markup out of the theme stylesheets", () => {
  const themes = fs
    .readdirSync(DIST_DIR)
    .filter(name => /^theme-.+\.css$/.test(name) && !name.endsWith("-auto.css"))
    .map(theme => ({ theme, css: withoutNegations(fs.readFileSync(path.join(DIST_DIR, theme), "utf-8")) }));
  expect(themes.length).toBeGreaterThan(0);
  for (const [sheet, scopes] of Object.entries(TEMPLATE_ONLY_SCOPES)) {
    const shipped = fs.readFileSync(
      path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "pages", sheet),
      "utf-8"
    );
    for (const scope of scopes) {
      const selector = new RegExp(`\\.${scope}(?![\\w-])`);
      expect(shipped, `${sheet} should style .${scope}`).toMatch(selector);
      for (const { theme, css } of themes)
        expect(
          css,
          `${theme} styles .${scope}, which only the template pack renders; move the rule to styles/pages/${sheet}`
        ).not.toMatch(selector);
    }
  }
});

it("loads the template-only rules right after the theme stylesheet, in the theme's order", () => {
  // They were part of the theme, so the component and page stylesheets must still come after them and override them.
  const assets = fs.readFileSync(path.join(ROOT_DIR, "templates", "base", "component_assets.tmpl"), "utf-8");
  const links = [...assets.matchAll(/<link rel="stylesheet" href="\{\{AssetUrlPrefix\}\}\/css\/([^"]+)">/g)].map(
    match => match[1]
  );
  const sheets = Object.keys(TEMPLATE_ONLY_SCOPES).map(sheet => `components/pages/${sheet}`);
  expect(links.slice(0, sheets.length)).toEqual(sheets);
  const navbar = fs.readFileSync(path.join(ROOT_DIR, "templates", "base", "head_navbar.tmpl"), "utf-8");
  expect(navbar.trimStart().startsWith('{{template "base/component_assets" .}}')).toBe(true);
});

it("stamps every template asset link with the hash of the shipped file", async () => {
  const { createHash } = await import("node:crypto");
  const output = path.join(DIST_DIR, "forgejo");
  const links = fs
    .readdirSync(path.join(output, "templates"), { recursive: true })
    .filter(file => String(file).endsWith(".tmpl"))
    .flatMap(file => [
      ...fs
        .readFileSync(path.join(output, "templates", String(file)), "utf-8")
        .matchAll(/\{\{AssetUrlPrefix\}\}\/((?:css|js)\/[^"?]+)(\?v=[0-9a-f]+)?"/g),
    ]);
  expect(links.length).toBeGreaterThan(0);
  for (const [, asset, version] of links) {
    const file = path.join(output, "public", "assets", asset);
    expect(fs.existsSync(file), `template links a missing asset: ${asset}`).toBe(true);
    const hash = createHash("sha256").update(fs.readFileSync(file)).digest("hex");
    expect(version, `unversioned asset link: ${asset}`).toBe(`?v=${hash.slice(0, 10)}`);
  }
});

it("defines the colour variables Forgejo 17 only sets in its own themes", () => {
  // Forgejo 17 reads these without a fallback (.text.green, Actions runner status, image diffs...). Undefined, the
  // coloured status icons all turned white.
  const required = [
    "--color-thin-green",
    "--color-thin-red",
    "--color-thin-purple",
    "--color-thin-violet",
    "--color-thin-orange",
    "--color-thin-blue",
    "--color-indicator-offline",
    "--color-indicator-idle",
    "--color-indicator-active",
    "--checkerboard-color-1",
    "--checkerboard-color-2",
    "--fancy-card-bg",
    "--color-light-mimic-enabled",
  ];
  // Auto themes only import a light and a dark file.
  const themes = fs.readdirSync(DIST_DIR).filter(name => /^theme-.+\.css$/.test(name) && !name.endsWith("-auto.css"));
  expect(themes.length).toBeGreaterThan(0);
  for (const theme of themes) {
    const css = fs.readFileSync(path.join(DIST_DIR, theme), "utf-8");
    for (const variable of required) expect(css, `${theme} defines ${variable}`).toContain(`${variable}:`);
  }
});

it("colours the plain stylesheets with variables every theme defines", () => {
  // The release page took GitHub's dark palette literally, so light, colorblind and catppuccin themes showed dark
  // rows, and a --github-* variable no theme sets only ever shows its hard-coded dark fallback.
  const stylesheets = ["styles", "components", "public"].flatMap(dir =>
    fs
      .readdirSync(path.join(ROOT_DIR, dir), { recursive: true })
      .map(String)
      .filter(file => file.endsWith(".css"))
      .map(file => path.join(dir, file))
  );
  const themes = fs.readdirSync(DIST_DIR).filter(name => /^theme-.+\.css$/.test(name) && !name.endsWith("-auto.css"));
  expect(themes.length).toBeGreaterThan(0);
  const themeCss = themes.map(theme => [theme, fs.readFileSync(path.join(DIST_DIR, theme), "utf-8")] as const);
  for (const file of stylesheets) {
    const css = fs.readFileSync(path.join(ROOT_DIR, file), "utf-8");
    for (const [, variable] of css.matchAll(/var\((--github-[\w-]+)/g)) {
      for (const [theme, output] of themeCss)
        expect(output, `${theme} defines ${variable} (${file})`).toContain(`${variable}:`);
    }
  }
  // Only declaration values carry colours; an id selector such as #add-external-link reads like one.
  const releases = fs
    .readFileSync(path.join(ROOT_DIR, "styles/pages/releases.css"), "utf-8")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  const values = [...releases.matchAll(/:\s*([^;{}]+);/g)].map(([, value]) => value);
  expect(values.filter(value => /#[\da-f]{3,8}\b|rgba?\(/i.test(value))).toEqual([]);
});

it("resets Fomantic's will-change on dropdown menus and modals", () => {
  // will-change keeps the element on its own GPU layer; at a fractional position its text renders blurry.
  for (const file of ["styles/public/dropdown/dropdown.ts", "styles/public/modal.ts"]) {
    expect(fs.readFileSync(path.join(ROOT_DIR, file), "utf-8"), file).toContain("will-change: auto;");
  }
});

// Start at a rule boundary so a long custom-property block is scanned once instead of from every byte.
function textareaTransitions(css: string): string[] {
  return [...css.matchAll(/(?:^|[{}])[^{}]*\btextarea\b[^{}]*\{[^{}]*?\btransition:([^;}]+)/g)].map(match => match[1]);
}

it("finds textarea transitions in first, adjacent and nested rules", () => {
  expect(
    textareaTransitions(
      "textarea{transition:all}.a textarea{transition:none}@media print{input,textarea{transition:color 1s}}"
    )
  ).toEqual(["all", "none", "color 1s"]);
});

it("shows the textarea focus ring immediately in every theme", () => {
  const themes = fs.readdirSync(DIST_DIR).filter(name => /^theme-.+\.css$/.test(name) && !name.endsWith("-auto.css"));
  expect(themes.length).toBeGreaterThan(0);
  for (const theme of themes) {
    const css = fs.readFileSync(path.join(DIST_DIR, theme), "utf-8");
    // A transition on all properties starts the outline at the text colour and the browser's default width.
    expect(textareaTransitions(css), theme).toEqual([
      expect.stringMatching(/^background-color [^,]*(?:cubic-bezier\([^)]+\))?$/),
    ]);
  }
});

function movingPressedSelectors(css: string): string[] {
  return [...css.matchAll(/(?:^|[{};])([^{};]*:active[^{};]*)\{[^{}]*\b(?:transform|translate):(?!none)/g)].map(
    ([, list]) => list.trim()
  );
}

it("detects pressed selectors at the start of a sheet and after a nested declaration", () => {
  expect(
    movingPressedSelectors(
      ".a:active{translate:1px}.b{color:red;&:active{transform:scale(.9)}}.c:active{transform:none}"
    )
  ).toEqual([".a:active", "&:active"]);
});

it("keeps pressed buttons and the merge menu where GitHub has them", () => {
  // GitHub's buttons only change colour when pressed. A transform would also make the pressed button the
  // positioning parent of a menu inside it, which moved the open merge menu while its caret was held (#198).
  const themes = fs.readdirSync(DIST_DIR).filter(name => /^theme-.+\.css$/.test(name) && !name.endsWith("-auto.css"));
  expect(themes.length).toBeGreaterThan(0);
  for (const theme of themes) {
    const css = fs.readFileSync(path.join(DIST_DIR, theme), "utf-8");
    expect(movingPressedSelectors(css), theme).toEqual([]);
    const buttonTransition = css.match(/\.ui\.button\{transition:([^;}]*)/)?.[1];
    expect(buttonTransition, theme).toContain("background-color");
    expect(buttonTransition, theme).not.toContain("transform");
    // The merge method menu is 320px wide and hangs from the caret, its right edge on the caret's, from 768px as on
    // GitHub; on a phone it stays on the button group's left edge, where Forgejo's merge box puts the group. A method's
    // name wraps, never cut off (#276), and takes none of Forgejo's padding beside the row's own, so a one-line row is
    // GitHub's 32px with or without the theme's templates.
    expect(css, theme).toContain(
      ".merge-button>.ui.dropdown.icon.button{@media (width>=768px){position:relative;" +
        "&>.menu{inset:calc(100% + 1px) -1px auto auto}}" +
        "&>.menu{width:min(320px,100vw - 32px)}" +
        "&>.menu>.item>.action-text{white-space:normal;overflow-wrap:anywhere;padding:0}}"
    );
  }
});

it("keeps :has() off elements that wrap a whole page", () => {
  // Chrome re-evaluates a :has() whenever its subtree changes. On an element that wraps the page, a folded diff file,
  // an opened comment editor or a selected line in a large file restyles every element on the page.
  const output = path.join(DIST_DIR, "forgejo", "public", "assets", "css");
  const pageWrapper =
    /(?:^|[\s,{}>~+(])(?:body|html|:root|\.page-content|\.ui\.container|#diff-container)(?:[.#[:][^\s,{}>~+]*)?:has\(/m;
  const files = fs
    .readdirSync(output, { recursive: true })
    .map(String)
    .filter(file => file.endsWith(".css"));
  expect(files.length).toBeGreaterThan(0);
  for (const file of files) {
    const match = fs.readFileSync(path.join(output, file), "utf-8").match(pageWrapper);
    expect(match?.[0], `${file} puts :has() on a page wrapper`).toBeUndefined();
  }
});

it("versions the theme stylesheet link and the auto themes' imports", async () => {
  const { createHash } = await import("node:crypto");
  const version = (...files: string[]) => {
    const hash = createHash("sha256");
    for (const file of files) hash.update(fs.readFileSync(file));
    return hash.digest("hex").slice(0, 10);
  };
  const themeFiles = fs
    .readdirSync(DIST_DIR)
    .filter(name => /^theme-.+\.css$/.test(name))
    .sort()
    .map(name => path.join(DIST_DIR, name));

  const headStyle = fs.readFileSync(path.join(DIST_DIR, "forgejo", "templates", "base", "head_style.tmpl"), "utf-8");
  expect(headStyle).toContain('href="{{AssetUrlPrefix}}/css/index.css?v={{AssetVersion}}"');
  expect(headStyle).toContain(
    `href="{{AssetUrlPrefix}}/css/theme-{{ThemeName .SignedUser | PathEscape}}.css?v={{AssetVersion}}-${version(...themeFiles)}"`
  );

  const autoThemes = themeFiles.filter(file => file.endsWith("-auto.css"));
  expect(autoThemes.length).toBeGreaterThan(0);
  for (const file of autoThemes) {
    const imports = [...fs.readFileSync(file, "utf-8").matchAll(/@import "\.\/([^"?]+)(\?v=[0-9a-f]+)?"/g)];
    expect(imports.length, path.basename(file)).toBeGreaterThan(0);
    for (const [, imported, query] of imports)
      expect(query, `${path.basename(file)} imports ${imported}`).toBe(`?v=${version(path.join(DIST_DIR, imported))}`);
    expect(fs.readFileSync(path.join(DIST_DIR, "forgejo", "public", "assets", "css", path.basename(file)))).toEqual(
      fs.readFileSync(file)
    );
  }
});

describe("非 auto 主题 CSS 内容验证", () => {
  for (const fileName of SOLID_THEME_FILES) {
    describe(fileName, () => {
      let css: string;

      beforeAll(() => {
        css = fs.readFileSync(path.join(DIST_DIR, fileName), "utf-8");
      });

      it("文件非空", () => {
        expect(css.length, `${fileName} 不应为空文件`).toBeGreaterThan(0);
      });

      it("包含 Gitea 主题元信息 (--is-dark-theme 或 color-scheme)", () => {
        const hasMeta = css.includes("--is-dark-theme") || css.includes("color-scheme");
        expect(hasMeta, `${fileName} 应包含主题元信息`).toBe(true);
      });

      it("包含 --color-primary 变量", () => {
        expect(css, `${fileName} 应包含 --color-primary 变量`).toMatch(/--color-primary\b/);
      });

      it("包含 --color-body 变量", () => {
        expect(css, `${fileName} 应包含 --color-body 变量`).toMatch(/--color-body\b/);
      });

      it("包含 --color-text 变量", () => {
        expect(css, `${fileName} 应包含 --color-text 变量`).toMatch(/--color-text\b/);
      });

      it("不包含 vanilla-extract 调试标识", () => {
        expect(css, `${fileName} 不应包含 _ve_ 调试标识`).not.toMatch(/_ve_/);
      });

      it("hex 颜色均为小写格式", () => {
        const hexColors = css.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
        const upperHex = hexColors.filter(c => /[A-F]/.test(c));
        expect(upperHex, `${fileName} 中存在大写 hex 颜色: ${upperHex.slice(0, 5).join(", ")}`).toEqual([]);
      });
    });
  }
});

describe("Forgejo 15 native integration", () => {
  const requiredSelectors = [
    "--color-selection-bg",
    ".repository-tab-nav.page-content.repository",
    ".button.primary:not(.ui)",
    ".total-contributions",
    ".vch__legend",
    ".codemirror-container",
  ];

  const requiredTemplates = [
    "base/head_navbar.tmpl",
    "base/head_navbar_icons.tmpl",
    "base/navbar_drawer.tmpl",
    "base/navbar_create_items.tmpl",
    "repo/commit_message_subject.tmpl",
    "repo/commit_page.tmpl",
    "repo/diff/box.tmpl",
    "repo/commits_list.tmpl",
    "repo/global_header.tmpl",
    "repo/header.tmpl",
    "repo/home.tmpl",
    "repo/home_header.tmpl",
    "repo/empty.tmpl",
    "repo/home_sidebar_bottom.tmpl",
    "repo/home_sidebar_top.tmpl",
    "repo/view_content.tmpl",
    "repo/view_list.tmpl",
    "user/dashboard/dashboard.tmpl",
    "user/heatmap.tmpl",
    "user/auth/signup.tmpl",
    "user/auth/signup_inner.tmpl",
  ];

  const unsupportedSelectorFamilies = [
    ".items-with-main",
    ".heatmap-grid",
    ".heatmap-legend-svg",
    ".branch-selector-dropdown",
    ".small-menu-items",
    ".context-user-switch",
    ".action-view-right-panel",
    ".repo-view-container",
    ".clone-panel-popup",
    ".workflow-graph",
    ".clone-panel-tab",
    ".ellipsis-text-items",
    ".comment-text-line",
    ".avatar-with-link",
    ".issue-sidebar-combo",
    ".item-secondary-info",
    ".fixed-text",
    ".empty-list",
    ".flex-divided-list",
    ".list-item-large-title",
    ".list-item-secondary-bar",
    ".list-item-title-progress",
    ".scope-middle",
    ".clear-selection",
    ".items-full-width",
    ".code-editor-container",
    ".navbar-admin-badge",
    ".theme-menu-item",
    ".signin-passkey",
    ".avatar-stack-names",
    ".gitea-vscode",
    ".gitea-vscodium",
  ];

  it("does not download release assets to show them", () => {
    // Every fetch of an asset counts as a download in Forgejo and transfers the whole file.
    const releases = fs.readFileSync(path.join(ROOT_DIR, "public", "assets", "js", "repo-releases.js"), "utf-8");
    const list = fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "release", "list.tmpl"), "utf-8");
    expect(releases).not.toContain("arrayBuffer");
    expect(releases).not.toContain("crypto.subtle");
    expect(list).not.toContain("data-digest-url");
  });

  it("includes Forgejo-native rules in the standard theme output", () => {
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");

    for (const selector of requiredSelectors) {
      expect(css, `Forgejo theme output should contain ${selector}`).toContain(selector);
    }
  });

  it("ships the rules for the theme's repository templates with the template pack", () => {
    const css = fs.readFileSync(
      path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "pages", "repository.css"),
      "utf-8"
    );

    for (const selector of [".repo-about-modal-overlay", ".repo-code-navigation"]) {
      expect(css, `the template pack's repository.css should contain ${selector}`).toContain(selector);
    }
  });

  it("uses GitHub's font lists and serves no font files, as GitHub's repository pages do", () => {
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");

    expect(css).toContain('--fonts-proportional:"Mona Sans VF", -apple-system, BlinkMacSystemFont');
    expect(css).toContain('--fonts-monospace:"Monaspace Neon", ui-monospace, SFMono-Regular');
    expect(css).not.toContain("@font-face");
    expect(fs.existsSync(path.join(DIST_DIR, "forgejo", "public", "assets", "fonts"))).toBe(false);
  });

  it("matches GitHub's measured repository navigation geometry", () => {
    const header = fs.readFileSync(path.join(ROOT_DIR, "styles", "templates", "repo", "header.ts"), "utf-8");
    const secondaryMenu = fs.readFileSync(
      path.join(ROOT_DIR, "styles", "public", "menu", "secondary_menu.ts"),
      "utf-8"
    );
    const navbarTemplate = fs.readFileSync(path.join(ROOT_DIR, "templates", "base", "head_navbar.tmpl"), "utf-8");
    const navbarStyle = fs.readFileSync(path.join(ROOT_DIR, "styles", "components", "navbar.ts"), "utf-8");

    expect(header).toContain("height: 52px;");
    expect(header).toContain("padding-top: 16px;");
    expect(header).toContain("border-bottom: 0;");
    // GitHub: the menu button, 12px, a bare 32px logo, 8px, "owner / repo" with a repository icon and no avatar.
    expect(navbarStyle).toContain("&#navbar-logo {");
    expect(navbarStyle).toContain("min-width: 32px;");
    expect(navbarTemplate.indexOf('id="navbar-drawer-toggle"')).toBeLessThan(
      navbarTemplate.indexOf('id="navbar-logo"')
    );
    expect(header).toContain("height: 48px;");
    expect(header).toContain("gap: 8px;");
    expect(header).toContain("margin: 0 7px;");
    expect(header).toContain(".repository-navbar-breadcrumb > a.repository-navbar-name");
    expect(header).toContain("margin: 0 0 8px !important;");
    expect(header).toContain("padding: 6px 8px !important;");
    expect(header).toContain("line-height: 21px;");
    expect(header).toContain("bottom: -8px;");
    expect(secondaryMenu).toContain(".overflow-menu-items {\n      gap: 8px;");
    expect(navbarTemplate).not.toContain("{{ctx.AvatarUtils.Avatar .Owner 16}}");
    expect(navbarTemplate).toContain("{{svg $repoIcon 16}}");
  });

  it("gives the header's icon buttons one look with GitHub's states", () => {
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    const navbarTemplate = fs.readFileSync(path.join(ROOT_DIR, "templates", "base", "head_navbar.tmpl"), "utf-8");
    const owner =
      "& #navbar-drawer-toggle,&:not(.navbar-menu-open)>.navbar-right:has(.user-menu,#logout-user-action)>:is(a.item,.ui.dropdown.item:not(:last-child)),&:not(.navbar-menu-open)>.navbar-right:has(#logout-user-action)>details.dropdown:not(:last-child)>summary,& .navbar-mobile-right>.item{";

    // The menu button, the desktop buttons of both the template pack and Forgejo's own header, and the phone's buttons
    // share one rule, and no other rule draws their border.
    expect(css.split(owner).length - 1).toBe(1);
    const bordered = css.match(
      /(?:navbar-drawer-toggle|navbar-right:has\(|navbar-mobile-right)[^{}]*\{(?:[^{}]*\{)?[^{}]*border:1px solid var\(--color-light-border\)/g
    );
    expect(bordered).toHaveLength(1);
    expect(navbarTemplate).toContain('<button type="button" id="navbar-drawer-toggle"');
    // GitHub: no fill at rest or while focused, the transparent control's fills on hover and while pressed, and a
    // focus ring inside the border; Forgejo's fill on hover and focus does not show through.
    const rule = css.slice(css.indexOf(owner));
    expect(rule).toContain(
      "&:focus{background:0 0}&:hover{background:var(--github-control-transparent-bgColor-hover)}&:active{background:var(--github-control-transparent-bgColor-active)}&:focus-visible{outline:2px solid var(--github-borderColor-accent-emphasis);outline-offset:-2px}"
    );
    // The avatar, in both headers: a 32px circle with GitHub's focus ring 2px outside it, and no margin utility.
    expect(css).toContain(
      "&:not(.navbar-menu-open)>.navbar-right>.ui.dropdown.item:last-child,&:not(.navbar-menu-open)>.navbar-right>details.dropdown:last-child>summary{"
    );
    expect(css).toContain(
      "&:focus-visible{outline:2px solid var(--github-borderColor-accent-emphasis);outline-offset:2px}& .not-mobile{display:none}"
    );
    expect(navbarTemplate).not.toMatch(/Avatar \.SignedUser 24 "tw-m/);
    // The unread dot keeps its ring in the header's colour on hover: a shadow, not Forgejo's recoloured border.
    expect(css).toContain(
      "& .notification_count,& .header-stopwatch-dot{content-visibility:hidden;background-color:var(--github-fgColor-accent);box-shadow:0 0 0 2px var(--color-nav-bg);border:0;"
    );
  });

  it("lays the header's create button out as GitHub does: a 50px button after a 20px divider, a 227px search", () => {
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    // The plus and the caret sit 8px and 4px in from the sides, and the divider hangs 13px left of the button, in both
    // the template pack's header and Forgejo's own.
    expect(css).toContain("&:is(.dropdown.item,summary){padding:0 4px 0 8px}");
    expect(css).toContain(
      '>:is(.ui.dropdown.item:not(:last-child),details.dropdown:not(:last-child)){margin-left:17px;position:relative;&:after{content:"";background:var(--color-light-border);width:1px;height:20px;position:absolute;top:50%;left:-13px;'
    );
    expect(css).toContain(".navbar-search{width:227px}");
    // GitHub's dot sits 3px below the top edge of its button, 9px above the icon's top edge.
    expect(css).toContain("top:-9px;left:calc(100% + 1px)");
  });

  it("lists all repositories after pull requests in the header, as GitHub does", () => {
    const icons = fs.readFileSync(path.join(ROOT_DIR, "templates", "base", "head_navbar_icons.tmpl"), "utf-8");
    // A dashboard link like issues and pull requests, so phones, which keep them in the drawer, hide it the same way.
    expect(icons).toContain(
      'class="item navbar-dashboard-link navbar-segment {{$itemExtraClass}}" href="{{AppSubUrl}}/explore/repos"'
    );
    expect(icons).toContain('{{svg "octicon-repo"}}');
    expect(icons.indexOf('href="{{AppSubUrl}}/pulls"')).toBeLessThan(
      icons.lastIndexOf('href="{{AppSubUrl}}/explore/repos"')
    );
    expect(icons.lastIndexOf('href="{{AppSubUrl}}/explore/repos"')).toBeLessThan(
      icons.indexOf('href="{{AppSubUrl}}/milestones"')
    );
    expect(icons).toContain('"Key" "navbar.all_repositories" "Fallback" (ctx.Locale.Tr "explore")');
    // GitHub's tooltips say "All issues" and "All pull requests", with Forgejo's words as the fallback.
    expect(icons).toContain('"Key" "navbar.all_issues" "Fallback" (ctx.Locale.Tr "issues")');
    expect(icons).toContain('"Key" "navbar.all_pull_requests" "Fallback" (ctx.Locale.Tr "pull_requests")');
    // The three are one segmented button, so the stylesheet needs each to say it is a segment.
    expect(icons.match(/navbar-dashboard-link navbar-segment/g)).toHaveLength(3);
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).toContain("&.navbar-segment{width:29.4px;min-width:0}");
    expect(css).toContain(
      "&:is(.navbar-segment+.navbar-segment){border-left-width:0;border-top-left-radius:0;border-bottom-left-radius:0;margin-left:-8px}"
    );
    expect(css).toContain(
      "&.navbar-segment:has(+.navbar-segment){border-top-right-radius:0;border-bottom-right-radius:0}"
    );
    // GitHub's dividers: the first segment's right border and the last one's left, and the middle has neither.
    expect(css).toContain("&:is(.navbar-segment+.navbar-segment:has(+.navbar-segment)){border-right-width:0}");
    expect(css).toContain("&:is(.navbar-segment+.navbar-segment+.navbar-segment){border-left-width:1px}");
  });

  it("keeps code in rendered titles small and tight to the text, as GitHub does", () => {
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).toContain("code.inline-code-block{border-radius:6px;padding:2px 4px;font-size:.9em;line-height:1}");
  });

  it("offers GitHub's repository switcher beside the repository name", () => {
    const navbar = fs.readFileSync(path.join(ROOT_DIR, "templates", "base", "head_navbar.tmpl"), "utf-8");
    const items = fs.readFileSync(path.join(ROOT_DIR, "templates", "base", "navbar_repository_switcher.tmpl"), "utf-8");
    const header = fs.readFileSync(path.join(ROOT_DIR, "styles", "templates", "repo", "header.ts"), "utf-8");

    // The caret follows the name and opens the owner's repositories, loaded only when the menu opens.
    expect(navbar.indexOf('class="repository-navbar-switcher"')).toBeGreaterThan(
      navbar.indexOf("repository-navbar-name")
    );
    expect(navbar).toContain('"Items" "base/navbar_repository_switcher"');
    expect(items).toContain('"components/repository/picker/picker"');
    expect(items).toContain('"Exclusive" true');
    expect(items).toContain('"Current" .Repository.ID');
    expect(items).toContain('"Lazy" true');
    expect(header).toContain("#navbar .repository-navbar-switcher");
    expect(header).toContain("width: 320px;");
  });

  it("offers GitHub's context switcher beside the owner to signed-in users", () => {
    const navbar = fs.readFileSync(path.join(ROOT_DIR, "templates", "base", "head_navbar.tmpl"), "utf-8");
    const switcher = fs.readFileSync(path.join(ROOT_DIR, "templates", "base", "navbar_owner_switcher.tmpl"), "utf-8");
    const items = fs.readFileSync(path.join(ROOT_DIR, "components", "dashboard", "context", "owners.tmpl"), "utf-8");
    const settings = fs.readFileSync(
      path.join(ROOT_DIR, "templates", "user", "settings", "organization.tmpl"),
      "utf-8"
    );

    // On the migration page .Org is the numeric owner ID. Only the organization context supplies .OrgLink.
    expect(navbar).toContain("{{$isOrganization := and (not .Repository) .OrgLink .Org}}");
    // A repository's owner, an organization and a profile each get the caret; signed out, the owner stays a link.
    expect(navbar.indexOf('"base/navbar_owner_switcher"')).toBeGreaterThan(navbar.indexOf("repository-navbar-owner"));
    expect(navbar.indexOf('"base/navbar_owner_switcher"')).toBeLessThan(navbar.indexOf("repository-navbar-separator"));
    expect(navbar).toContain('{{if $.IsSigned}}{{template "base/navbar_owner_switcher" dict "Owner" .Owner');
    expect(navbar).toContain('{{if .IsSigned}}{{template "base/navbar_owner_switcher" dict "Owner" .Org');
    expect(navbar).toContain('{{if .IsSigned}}{{template "base/navbar_owner_switcher" dict "Owner" .ContextUser');
    expect(switcher).toContain('"Items" "components/dashboard/context/owners"');
    expect(switcher).toContain('"Current" .Owner.HomeLink');
    // Every label is one of Forgejo's translations.
    expect(switcher).toContain('(ctx.Locale.Tr "home.my_orgs")');
    expect(items).toContain('{{ctx.Locale.Tr "admin.orgs.org_manage_panel"}}');
    expect(items).toContain('{{ctx.Locale.Tr "new_org.link"}}');
    expect(items).toContain('data-url="{{AppSubUrl}}/user/settings/organization"');
    expect(settings).toContain('data-theme-organization="{{.Name}}" data-theme-organization-link="{{.HomeLink}}"');
    // Admins can hide it with a custom variable; it shows by default.
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).toContain(
      ".repository-navbar-switcher.navbar-owner-switcher{display:var(--custom-owner-switcher,flex)}"
    );
  });

  it("credits the theme with its version in the footer", () => {
    const source = fs.readFileSync(path.join(ROOT_DIR, "templates", "base", "footer_content.tmpl"), "utf-8");
    const footer = fs.readFileSync(path.join(DIST_DIR, "forgejo", "templates", "base", "footer_content.tmpl"), "utf-8");

    // The link sits with Forgejo's own footer links and shows only the theme's name and version.
    expect(source).toContain('{{$themeVersion := "dev"}}');
    expect(source.indexOf('class="footer-theme"')).toBeGreaterThan(source.indexOf("/api/swagger"));
    expect(source.indexOf('class="footer-theme"')).toBeLessThan(source.indexOf('"custom/extra_links_footer"'));
    expect(source).toContain(
      '<a class="footer-theme" target="_blank" rel="noopener noreferrer" href="https://github.com/whereareiam/forgejo-github-theme">GitHub Theme {{$themeVersion}}</a>'
    );
    // The assembly stamps the release tag or git's description of the build.
    expect(footer).toMatch(/\{\{\$themeVersion := "(?!dev")[\w.+-]+"\}\}/);
    // Admins can hide it with a custom variable; it shows by default.
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).toContain(".github-footer .footer-theme{display:var(--custom-footer-credit,inline)}");
  });

  it("ships the mobile drawer assets and keeps its toggle independent of Forgejo's inline menu", () => {
    const navbar = fs.readFileSync(path.join(ROOT_DIR, "templates", "base", "head_navbar.tmpl"), "utf-8");
    expect(navbar).toContain('id="navbar-drawer-toggle" aria-controls="navbar-drawer" aria-haspopup="dialog"');
    expect(navbar).not.toContain('id="navbar-expand-toggle"');
    expect(navbar).toContain('href="{{AssetUrlPrefix}}/css/navbar-drawer.css"');
    expect(navbar).toContain('src="{{AssetUrlPrefix}}/js/navbar-drawer.js"');
    for (const [asset, source] of [
      ["css/navbar-drawer.css", "navbar-drawer.css"],
      ["js/navbar-drawer.js", "assets/js/navbar-drawer.js"],
    ]) {
      expect(fs.readFileSync(path.join(DIST_DIR, "forgejo", "public", "assets", asset), "utf-8")).toBe(
        fs.readFileSync(path.join(ROOT_DIR, "public", source), "utf-8")
      );
    }
  });

  it("follows GitHub's header on phones: owner over repository, and an avatar opening the account menu (#380)", () => {
    const base = (name: string) => fs.readFileSync(path.join(ROOT_DIR, "templates", "base", name), "utf-8");
    const navbar = base("head_navbar.tmpl");
    expect(navbar).toContain('id="navbar-account-toggle" aria-controls="navbar-account" aria-haspopup="dialog"');
    expect(navbar).toContain('{{if .IsSigned}}{{template "base/navbar_account" .}}{{end}}');
    const account = base("navbar_account.tmpl");
    expect(account).toContain('<dialog id="navbar-account"');
    // Everything the desktop's avatar menu and create menu reach.
    for (const target of [
      "/repo/create",
      "/notifications/subscriptions",
      "/user/settings",
      "/admin",
      "/user/logout",
      "base/navbar_account_create",
    ])
      expect(account).toContain(target);
    // The drawer only navigates; its repositories load once it opens.
    const drawer = base("navbar_drawer.tmpl");
    expect(drawer).not.toContain("/user/logout");
    expect(drawer).toContain('"ID" "navbar-drawer-repositories"');
    expect(navbar).toContain('data-theme-repo-picker-load="navbar-drawer-repositories"');
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}dark.css`), "utf-8");
    expect(css).toContain("grid-template-rows:20px 20px");
  });

  it("names the current page after the logo as GitHub does, keeping Explore in the drawer", () => {
    const navbar = fs.readFileSync(path.join(ROOT_DIR, "templates", "base", "head_navbar.tmpl"), "utf-8");
    const drawer = fs.readFileSync(path.join(ROOT_DIR, "templates", "base", "navbar_drawer.tmpl"), "utf-8");
    for (const [flag, label] of [
      ["PageIsDashboard", "dashboard"],
      ["PageIsIssues", "issues"],
      ["PageIsPulls", "pull_requests"],
      ["PageIsUserSettings", "settings"],
      ["PageIsAdmin", "admin_panel"],
      ["PageIsExplore", "explore"],
    ])
      expect(navbar).toMatch(
        new RegExp(`\\.${flag}\\}\\}\\s*<a class="item navbar-context-title[^>]*>{{ctx\\.Locale\\.Tr "${label}"}}`)
      );
    expect(navbar).toContain('<span class="item navbar-context-title not-mobile">{{.Title}}</span>');
    expect(navbar).not.toContain("profile-navbar-name");
    expect(drawer).toContain('{{ctx.Locale.Tr "explore"}}');
  });

  it("does not emit selector families from the newer Gitea markup", () => {
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");

    for (const selector of unsupportedSelectorFamilies) {
      expect(css, `Forgejo theme output should not contain ${selector}`).not.toContain(selector);
    }
  });

  it("matches GitHub notification segment sizing without applying the subscriptions switch", () => {
    const compactMenu = fs.readFileSync(path.join(ROOT_DIR, "styles", "public", "menu", "compact_menu.ts"), "utf-8");
    const notification = fs.readFileSync(path.join(ROOT_DIR, "styles", "components", "notification.ts"), "utf-8");

    expect(compactMenu).toContain(".page-content.user.notification:not(#notification_div) > .ui.container {");
    expect(compactMenu).not.toContain(".ui.container:has(");
    expect(compactMenu).not.toContain(".page-content.user.notification > .ui.container,");
    expect(notification).toContain("--switch-item-min-height: 32px;");
    expect(notification).toContain("background: light-dark(");
    expect(notification).toContain("${themeVars.github.controlTrack.bgColor.rest},");
    expect(notification).toContain("${themeVars.color.menu}");
    expect(notification).toContain("gap: 0;");
    expect(notification).toContain("height: 32px;");
    expect(notification).toContain("padding: 4px 12px;");
    expect(notification).toContain("${themeVars.github.controlKnob.bgColor.rest},");
    expect(notification).toContain("${themeVars.color.hover.self}");
    expect(notification).toContain("font-weight: 600;");
  });

  it("keeps header and clone interactions aligned with GitHub controls", () => {
    const navbar = fs.readFileSync(path.join(ROOT_DIR, "styles", "components", "navbar.ts"), "utf-8");
    const notification = fs.readFileSync(path.join(ROOT_DIR, "styles", "components", "notification.ts"), "utf-8");
    const repoContentStyle = fs.readFileSync(path.join(ROOT_DIR, "styles", "pages", "repository.css"), "utf-8");
    const repoContentTemplate = fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "view_content.tmpl"), "utf-8");

    expect(navbar).toContain("> .item {\n        border-radius: ${otherThemeVars.border.radius};");
    expect(navbar).toContain(".navbar-right:not(:has(.user-menu, #logout-user-action)) {\n      gap: 8px;");
    expect(navbar).toContain("> a.item {\n        align-items: center;");
    expect(notification).toContain("text-decoration: none;");
    expect(repoContentTemplate).toContain('class="repo-code-navigation"');
    expect(repoContentTemplate).toContain('class="repo-code-body"');
    expect(repoContentTemplate).toContain('svg "octicon-terminal" 16');
    expect(repoContentStyle).toContain("border-radius: 12px;");
    expect(repoContentStyle).toContain("width: min(400px, calc(100vw - 32px));");
    expect(repoContentStyle).toContain("grid-template-rows: 32px 32px auto;");
    expect(repoContentStyle).toContain("border-radius: var(--border-radius) !important;");
    expect(repoContentStyle).toContain("font-size: 14px;");
    expect(repoContentStyle).toContain("padding: 0 !important;");
    expect(repoContentStyle).toContain(".repo-code-actions > li > a:hover");
  });

  it("shows the repository title row only on the code home, as GitHub does", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, "templates", ...parts), "utf-8");

    expect(read("repo", "header.tmpl")).not.toContain("<");
    expect(read("repo", "home.tmpl")).toContain('{{template "repo/home_header" .}}');
    expect(read("repo", "empty.tmpl")).toContain('{{template "repo/home_header" .}}');
    for (const page of [
      ["repo", "release", "list.tmpl"],
      ["repo", "tag", "list.tmpl"],
      ["repo", "diff", "compare.tmpl"],
    ])
      expect(read(...page)).not.toContain('template "repo/header"');
  });

  it("links uploaded repository logos to the repository and keeps the owner avatar otherwise (#326)", () => {
    const header = fs.readFileSync(path.join(DIST_DIR, "forgejo", "templates", "repo", "home_header.tmpl"), "utf-8");
    const avatar = header.slice(header.indexOf('class="flex-item-leading"'), header.indexOf('class="flex-item-main"'));
    expect(avatar).toContain("{{if and .Avatar (ne .Avatar (print .ID))}}");
    const [upload, owner] = avatar.split("{{else}}");
    expect(upload).toContain('href="{{$.RepoLink}}" aria-label="{{.FullName}}"');
    expect(upload).toContain('{{template "repo/icon" .}}');
    expect(owner).toContain('href="{{.Owner.HomeLink}}" aria-label="{{.Owner.Name}}"');
    expect(owner).toContain("{{ctx.AvatarUtils.Avatar .Owner 24}}");
  });

  it("lists the viewer's forks and offers creation only when Forgejo permits it (#342)", () => {
    const menu = fs.readFileSync(path.join(DIST_DIR, "forgejo", "templates", "repo", "header_fork_menu.tmpl"), "utf-8");
    expect(menu).toMatch(/{{range \.UserAndOrgForks}}[^]*?href="{{\.Link}}"[^]*?{{\.FullName}}[^]*?{{end}}/);
    expect(menu).toMatch(/{{if and \.CanSignedUserFork \(not \.UserAndOrgForks\)}}[^]*?"repo.forks.none_owned"/);
    expect(menu).toContain("{{if or .HideRepoInfo .IsBlame (not (or .UserAndOrgForks .CanSignedUserFork))}}");
    expect(menu).toContain('href="{{.Repository.Link}}/forks"');
    expect(menu).toMatch(
      /{{if \.CanSignedUserFork}}[^]*?role="separator"[^]*?href="{{\.RepoLink}}\/fork"[^]*?"repo.forks.create"/
    );
  });

  it("keeps the repository features Forgejo's own templates render", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const header = read("templates", "repo", "home_header.tmpl");
    expect(header).toContain('commandfor="funding-modal"');
    expect(header).toContain('{{template "shared/funding" .}}');
    expect(header.indexOf("repo-header-donation")).toBeLessThan(header.indexOf('template "repo/watch_unwatch"'));

    const compare = read("components", "repository", "compare", "compare.tmpl");
    expect(compare).toContain("{{if and .CanCompareOrPull .IsViewBranch (not .Repository.IsArchived)}}");
    expect(compare).toContain('href="{{.BaseRepo.Link}}/compare/');
    for (const page of ["view_content.tmpl", "source_tree.tmpl"])
      expect(read("templates", "repo", page)).toContain('{{template "components/repository/compare/compare" .}}');

    const releases = read("templates", "repo", "release", "list.tmpl");
    expect(releases).toContain('ctx.Locale.Tr "repo.release.ahead.commits" $release.NumCommitsBehind');
    expect(releases).toContain('class="github-release-ref github-release-ahead"');
    expect(releases).not.toContain('{{svg "octicon-diff" 16}}');
    // GitHub's assets show no download count (it shows a digest Forgejo does not record), and its commit is 7 characters.
    expect(releases).not.toContain("DownloadCount");
    expect(releases).toContain('<code class="github-release-sha">{{slice $release.Sha1 0 7}}</code>');
    expect(releases).not.toContain("ShortSha");
    // The checks sit in the commit item, 4px after the SHA, as GitHub's signature badge does, and "N commits" joins it
    // after a middle dot.
    const commit = releases.slice(releases.indexOf('<span class="github-release-commit">'));
    const commitItem = commit.slice(0, commit.indexOf("\n\t\t\t\t\t\t\t\t\t</span>"));
    expect(commitItem).toContain('<code class="github-release-sha">');
    expect(commitItem).toContain('"AdditionalClasses" "github-release-status"');
    expect(commitItem).toContain('<span class="github-release-commit-separator" aria-hidden="true">·</span>');
    expect(commitItem).toContain('class="github-release-ref github-release-ahead"');

    expect(read("templates", "repo", "actions", "runs_list.tmpl")).toContain(
      "{{RenderCommitMessage ctx .Title ($.Repository.ComposeMetas ctx)}}"
    );

    const settings = read("templates", "repo", "diff", "view_settings.tmpl");
    for (const mode of ["show-all", "ignore-all", "ignore-change", "ignore-eol"])
      expect(settings).toContain(`whitespace=${mode}&amp;`);

    const file = read("templates", "repo", "view_file.tmpl");
    expect(file).toContain("{{range .FileErrorDetails}}");
    expect(file).not.toContain('tw-whitespace-pre"');
  });

  it("lays out releases and tags in the shared sidebar, as GitHub's releases page does", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const sidebar = read("templates", "repo", "release", "sidebar.tmpl");
    expect(sidebar).toContain('{{template "components/common/sidebar/toggle" .}}');
    expect(sidebar).toContain("data-theme-sidebar-outline");
    expect(sidebar).toContain('ctx.Locale.Tr "repo.releases"');
    expect(sidebar).toContain('ctx.Locale.Tr "repo.tags"');
    for (const page of [
      ["templates", "repo", "release", "list.tmpl"],
      ["templates", "repo", "tag", "list.tmpl"],
    ]) {
      const template = read(...page);
      expect(template).toContain('{{template "repo/release/sidebar" .}}');
      expect(template).toContain('data-theme-sidebar="releases_sidebar_collapsed"');
      expect(template).toContain("data-theme-sidebar-expand");
      expect(template).not.toContain("theme-switch");
    }
    // The sidebar controller marks the release in view; the page script no longer keeps its own list.
    expect(read("public", "assets", "js", "repo-releases.js")).not.toMatch(/github-release-(toc|mobile-toc)/);
    expect(read("styles", "pages", "releases.css")).not.toMatch(/github-release-(toc|mobile-toc|toolbar|content)\b/);
  });

  it("lists labels and milestones in the issue sidebar layout with the shared box list", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const sidebar = read("templates", "repo", "issue", "sidebar.tmpl");
    expect(sidebar).toContain('{{if $isMilestonePage}}active{{end}}" href="{{.RepoLink}}/milestones"');
    expect(sidebar).toContain('{{if .PageIsLabels}}active{{end}}" href="{{.RepoLink}}/labels"');
    for (const page of ["labels.tmpl", "milestones.tmpl", "milestone_issues.tmpl", "milestone_new.tmpl"]) {
      const template = read("templates", "repo", "issue", page);
      expect(template, page).toContain('{{template "repo/issue/sidebar" .}}');
      expect(template, page).not.toContain('template "repo/issue/navbar"');
    }
    expect(read("templates", "repo", "issue", "milestones.tmpl")).toContain(
      'template "components/repository/milestone/list"'
    );
    expect(read("templates", "user", "dashboard", "milestones.tmpl")).toContain(
      'template "components/repository/milestone/list"'
    );
    expect(read("templates", "repo", "issue", "labels", "label_list.tmpl")).toContain(
      'template "components/repository/label/list"'
    );
    expect(read("templates", "repo", "issue", "milestone_issues.tmpl")).toContain('"themeList" "issues"');
    // The project, milestone and label lists share GitHub's Box list and its Open/Closed tabs.
    for (const list of [
      ["components", "project", "list", "list.tmpl"],
      ["components", "repository", "milestone", "list.tmpl"],
      ["components", "repository", "label", "list.tmpl"],
    ])
      expect(read(...list)).toContain('class="theme-box-list');
    expect(read("components", "repository", "label", "actions.tmpl")).toContain("edit-label-button");
    expect(read("templates", "base", "component_assets.tmpl")).toContain(
      "/css/components/common/box-list/box-list.css"
    );
  });

  it("shows the repository history as GitHub's Commits page grouped by day", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const commits = read("templates", "repo", "commits.tmpl");
    expect(commits).toContain('{{ctx.Locale.Tr "repo.commits.commits"}}');
    expect(commits).not.toContain('template "repo/sub_menu"');
    expect(commits).toContain('"Items" "repo/commits_search_scope"');
    for (const list of [
      ["templates", "repo", "commits_list.tmpl"],
      ["templates", "repo", "pulls", "commits_list.tmpl"],
    ])
      expect(read(...list)).toContain('template "components/repository/commit-groups/commit-groups"');
    expect(read("components", "repository", "commit-groups", "commit-groups.tmpl")).toContain(
      '<article class="theme-commit-group">'
    );
    expect(fs.existsSync(path.join(ROOT_DIR, "public", "pull-commits.css"))).toBe(false);
    expect(read("templates", "base", "component_assets.tmpl")).toContain("/css/components/pages/commits.css");
  });

  it("shows the wiki as GitHub's: a page beside its Pages box, the pages index, revisions and editor", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const wiki = (name: string) => read("templates", "repo", "wiki", `${name}.tmpl`);
    expect(wiki("start")).toContain('<div class="theme-empty theme-wiki-blankslate">');
    expect(wiki("start")).toContain("{{if and .CanWriteWiki (not .Repository.IsMirror)}}");
    const view = wiki("view");
    expect(view).toContain('"counters.n_commits"');
    expect(view).toContain('<details class="theme-wiki-pages"{{if not .sidebarPresent}} open{{end}}>');
    expect(view).toContain('"Local" true "ID" "wiki-pages-filter"');
    // Forgejo's hooks: the content search, the table of contents its script folds on phones, the clone switch.
    expect(view).toContain('"Live" (print $.RepoLink "/wiki/search") "LiveTarget" "#wiki-search"');
    expect(read("components", "common", "search", "search.tmpl")).toContain(
      'hx-get="{{.Live}}" hx-target="{{.LiveTarget}}" hx-swap="innerHTML" hx-trigger="keyup changed delay:.5s"'
    );
    expect(view).toContain('class="markup wiki-content-toc theme-wiki-toc"');
    expect(view).toContain('{{template "repo/clone_buttons" .}}');
    // Forgejo's way to the pages index stays at the foot of the Pages box.
    expect(view).toContain('href="{{.RepoLink}}/wiki/?action=_pages"');
    expect(view).toContain("/js/repo-wiki.js");
    // Delete page lives on the edit page, as on GitHub, with the same confirmation.
    expect(view).not.toContain("delete-wiki-page");
    const editor = wiki("new");
    expect(editor).toContain('data-modal-id="delete-wiki-page"');
    expect(editor).toContain('<div class="ui g-modal-confirm delete modal" id="delete-wiki-page">');
    for (const field of ['name="title"', 'name="message"', '"TextareaName" "content"']) expect(editor).toContain(field);
    expect(wiki("pages")).toContain('class="wiki-git-entry muted"');
    expect(wiki("revision")).toContain('{{template "repo/commit_list_item" dict "Commit" . "Page" $}}');
    expect(read("components", "common", "editor", "editor.css")).toContain(".page-content.repository.wiki.new");
    expect(read("templates", "base", "component_assets.tmpl")).toContain("/css/components/pages/wiki.css");
    expect(
      fs.existsSync(path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "pages", "wiki.css"))
    ).toBe(true);
  });

  it("lists branches in GitHub's branch tables with Forgejo's branch actions", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const page = read("templates", "repo", "branch", "list.tmpl");
    expect(page).not.toContain('template "repo/sub_menu"');
    expect(page).toContain('"Default" .DefaultBranchBranch');
    expect(page).toContain('id="create-branch-modal"');
    expect(page).toContain('id="rename-branch-modal"');
    const row = read("components", "repository", "branch", "row.tmpl");
    expect(row).toContain("delete-button delete-branch-button");
    expect(row).toContain("restore-branch-button");
    expect(row).toContain('class="theme-branch-name"');
    const actions = read("components", "repository", "branch", "actions.tmpl");
    expect(actions).toContain("show-create-branch-modal");
    expect(actions).toContain("show-rename-branch-modal");
    expect(read("styles", "components", "issues", "issue.ts")).toContain(".theme-branch-name {");
  });

  it("shares GitHub's nav list between settings and Insights", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    for (const navbar of [
      ["templates", "repo", "navbar.tmpl"],
      ["templates", "repo", "settings", "navbar.tmpl"],
      ["templates", "user", "settings", "navbar.tmpl"],
      ["templates", "org", "settings", "navbar.tmpl"],
      ["templates", "admin", "navbar.tmpl"],
    ])
      expect(read(...navbar)).toContain('class="ui fluid vertical menu theme-nav-list"');
    expect(read("components", "common", "nav-list", "nav-list.css")).toContain(".ui.vertical.menu.theme-nav-list {");
    expect(read("components", "common", "settings", "settings.css")).not.toContain("& > .item.active");
    expect(read("templates", "repo", "activity.tmpl")).toContain("flex-container github-insights");
  });

  it("names and orders a person's profile tabs as GitHub does, with Forgejo's search and empty-state strings", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const tabs = read("templates", "user", "overview", "header.tmpl");
    // Overview, Repositories, Projects, Packages, Stars; Forgejo's own tabs after them.
    const order = ["?tab=repositories", "/-/projects", "/-/packages", "?tab=stars", "/-/code", "?tab=activity"].map(t =>
      tabs.indexOf(t)
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(tabs).toContain('{{svg "octicon-star"}} Stars');
    // The profile's funding links open from a Sponsor-style button beside Follow.
    const avatar = read("templates", "shared", "user", "profile_big_avatar.tmpl");
    expect(avatar).toContain('command="show-modal" commandfor="funding-modal"');
    expect(avatar).toContain('{{template "shared/funding" .}}');
    const search = read("templates", "user", "profile_repository_search.tmpl");
    expect(search).toContain('"Placeholder" (ctx.Locale.Tr "search.repo_kind")');
    expect(search).toContain('>{{ctx.Locale.Tr "search.verb"}}</button>');
    const packages = read("components", "package", "list", "list.tmpl");
    expect(packages).toContain('class="theme-package-list-header"');
    expect(packages.indexOf('name="type"')).toBeLessThan(packages.indexOf('"components/common/search/search"'));
    expect(read("components", "project", "list", "list.tmpl")).toContain(
      'ctx.Locale.Tr "repo.issues.filter_project_none"'
    );
  });

  it("matches GitHub's personal settings: the centred column, the header, key buttons, plain empty lines and org settings", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const head = read("templates", "user", "settings", "layout_head.tmpl");
    expect(head).toContain('"Subtitle" (ctx.Locale.Tr "concept_user_individual")');
    expect(head).toContain('"LinkLabel" (ctx.Locale.Tr "your_profile")');
    const css = read("components", "common", "settings", "settings.css");
    expect(css).toContain(
      ".page-content.user.settings > .ui.container:is(.theme-settings-context-container, .theme-settings) {"
    );
    expect(css).toContain("max-width: 980px !important;");
    expect(read("templates", "user", "settings", "keys_ssh.tmpl")).toContain('ctx.Locale.Tr "settings.add_key"');
    expect(read("templates", "user", "settings", "keys_gpg.tmpl")).toContain('ctx.Locale.Tr "settings.add_key"');
    for (const file of [
      ["templates", "user", "settings", "keys_ssh.tmpl"],
      ["templates", "shared", "blocked_users_list.tmpl"],
    ])
      expect(read(...file), file.join("/")).toContain('"Plain" true');
    expect(read("components", "common", "settings", "blankslate.tmpl")).toContain(
      'class="theme-settings-blankslate-plain"'
    );
    // GitHub's Edit on the picture: Upload a photo opens the hidden file field, which sends itself as the custom picture.
    const profile = read("templates", "user", "settings", "profile.tmpl");
    expect(profile).toContain(
      '"Label" (ctx.Locale.Tr "edit") "Small" true "NoCaret" true "Items" "user/settings/avatar_menu"'
    );
    expect(profile).toContain('<input type="hidden" name="source" value="local">');
    expect(profile).toContain("event.target.form.requestSubmit()");
    const menu = read("templates", "user", "settings", "avatar_menu.tmpl");
    expect(menu).toContain(
      '<label class="theme-dropdown-action" for="new-avatar">{{template "theme/phrase" dict "Key" "settings.avatar.upload" "Fallback" (ctx.Locale.Tr "settings.choose_new_avatar")}}</label>'
    );
    expect(menu).toContain('form="avatar-gravatar-form"');
    expect(menu).toContain('ctx.Locale.Tr "settings.delete_current_avatar"');
    // The Gravatar choice sends the address typed under the picture, not only the stored one.
    expect(profile).toContain('<form id="avatar-gravatar-form" class="ui form theme-avatar-gravatar"');
    expect(profile).toContain('<input id="gravatar" name="gravatar" value="{{.SignedUser.AvatarEmail}}"');
    expect(profile).not.toContain('<input type="hidden" name="gravatar"');
    // Section titles sit inside their fieldset, not on its border, and the picture's title matches them.
    const settingsCss = read("components", "common", "settings", "settings.css");
    expect(settingsCss).toMatch(/fieldset > legend \{\s*float: left;\s*width: 100%;\s*border: 0;/);
    expect(settingsCss).toContain("& .theme-settings-aside > h3 {");
    expect(read("components", "common", "nav-list", "nav-list.css")).toMatch(
      /& summary > \.svg:first-child \{\s*flex: none;\s*margin: 0;/
    );
    expect(read("components", "common", "dropdown", "dropdown.tmpl")).toContain("{{if not .NoCaret}}");
    const orgs = read("templates", "user", "settings", "organization.tmpl");
    expect(orgs).toContain("{{if .IsOwnedBy ctx $.SignedUser.ID}}");
    expect(orgs).toContain('href="{{.OrganisationLink}}/settings"');
  });

  it("matches GitHub's settings sub-pages with explicit hooks and Forgejo's own fields and confirmations", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const css = read("components", "common", "settings", "settings.css");
    // The overridden pages mark their rows and add forms; the structural guesses they replaced are gone.
    expect(css).not.toContain('input[name="email"]');
    expect(css).not.toContain(":has(> form)");
    expect(css).not.toContain(".theme-settings-blankslate:has(> .svg)");
    for (const hook of [
      "& .theme-settings-box {",
      "& .ui.form.theme-settings-field-row,",
      "& .theme-settings-blankslate-spacious {",
      "& .theme-settings-nested {",
      "& table.theme-settings-table {",
    ])
      expect(css).toContain(hook);
    expect(read("components", "common", "form", "form.css")).toContain(
      '& label:not(.theme-form-choice):has(> input:is([type="checkbox"], [type="radio"])) {'
    );
    // Rules that lose to Forgejo's or the shared form's specificity unless they say more: the approvals field, the
    // empty multiple dropdown's search input and the deliveries' tabs.
    const page = read("styles", "pages", "settings.css");
    expect(page).toContain('& fieldset > label > input[type="number"][name="required_approvals"] {');
    expect(page).toContain("padding: 8px 12px !important;");
    expect(read("components", "common", "form", "form.css")).toMatch(
      /& > input\.search \{\s+height: 20px;\s+min-height: 0;/
    );

    const account = read("templates", "user", "settings", "account.tmpl");
    expect(account).toContain('class="ui form theme-settings-field-row"');
    expect(account).toContain('data-modal-id="delete-email"');
    expect(account).toContain('data-modal-id="delete-account" data-type="form" data-form="#delete-form"');
    for (const method of ["SENDACTIVATION", "PRIMARY", "NOTIFICATION"]) expect(account).toContain(`value="${method}"`);

    const twofa = read("templates", "user", "settings", "security", "twofa.tmpl");
    expect(twofa).toContain('"Icon" "octicon-shield-lock"');
    expect(twofa).toContain('data-modal-id="disable-twofa" data-type="form" data-form="#disable-form"');
    expect(twofa).toContain("/user/settings/security/two_factor/regenerate_scratch");
    const webauthn = read("templates", "user", "settings", "security", "webauthn.tmpl");
    expect(webauthn).toContain('<button id="register-webauthn"');
    expect(webauthn).toContain('<input id="nickname" name="nickname"');
    expect(webauthn).toContain('{{template "user/auth/webauthn_error" .}}');
    expect(read("templates", "user", "settings", "security", "twofa_enroll.tmpl")).toContain(
      '<input id="passcode" name="passcode"'
    );

    const tokens = read("templates", "user", "settings", "applications.tmpl");
    expect(tokens).toContain('data-modal-id="regenerate-token"');
    expect(tokens).toContain('data-modal-id="delete-token"');
    expect(read("templates", "user", "settings", "applications_oauth2_list.tmpl")).toContain(
      'name="confidential_client"'
    );
    // Theme and language are shared selects posting the fields Forgejo's dropdowns posted, sized as a form field.
    const appearance = read("templates", "user", "settings", "appearance.tmpl");
    expect(appearance).toContain('<select class="theme-select" id="ui" name="theme">');
    expect(appearance).toContain('<select class="theme-select" id="language" name="language">');
    expect(read("components", "common", "form", "form.css")).toContain("& .field > .theme-select-wrap {");

    // Every option of a branch rule keeps the ID its script toggles; the nested ones gain the hook.
    const rule = read("templates", "repo", "settings", "protected_branch.tmpl");
    for (const box of ["whitelist_box", "approvals_whitelist_box", "merge_whitelist_box", "ignore_stale_approvals_box"])
      expect(rule).toMatch(new RegExp(`id="${box}" class="[^"]*theme-settings-nested`));
    expect(rule).toContain('id="statuscheck_contexts_box" class="checkbox-sub-item field theme-settings-nested');
    const history = read("templates", "repo", "settings", "webhook", "history.tmpl");
    expect(history).toContain('id="test-delivery" data-link="{{.Link}}/test" data-redirect="{{.Link}}"');
    expect(history).toContain('class="theme-settings-delivery-id toggle show-panel"');
    expect(history).toContain('<div class="ui top attached tabular menu">');

    expect(read("templates", "base", "component_assets.tmpl")).toContain("css/components/pages/settings.css");
    expect(
      fs.existsSync(path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "pages", "settings.css"))
    ).toBe(true);
  });

  it("lists a repository's packages like a user's or an organization's", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    expect(read("templates", "repo", "packages.tmpl")).toContain('{{template "components/package/list/list" .}}');
    expect(read("templates", "user", "profile_packages.tmpl")).toContain(
      '{{template "components/package/list/list" .}}'
    );
    // Forgejo's flash message is a classless div; the old list rule boxed it into a stray line.
    expect(read("styles", "components", "repo", "packages.ts")).not.toContain("div:not([class])");
    expect(read("scripts", "assembleForgejo.ts")).toContain('readdirSync(join(root, "components"))');
    expect(
      fs.existsSync(
        path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "package", "list", "list.css")
      )
    ).toBe(true);
  });

  it("gives the create pages GitHub's page heading and the settings form groups", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const form = read("components", "common", "form", "form.css");
    expect(form).toContain(".page-content.new:is(.repo, .org, .migrate, .fork, .milestone)");
    expect(form).toContain(".inline.field > label:first-child:empty");
    expect(read("components", "common", "settings", "settings.css")).not.toContain("& .ui.checkbox {");
    const create = read("styles", "pages", "create.css");
    expect(create).toContain(".page-content.new:is(.repo, .org, .migrate, .fork) .ui.form > .ui.attached.segment");
    expect(create).toContain(".page-content.new.repo .theme-create-box");
    expect(create).toContain(".page-content.repository.new.migrate .migrate-entries");
    expect(create).toContain("grid-template-columns: repeat(2, minmax(0, 1fr));");
    expect(form).toContain('input[type="checkbox"].theme-toggle-switch');
    expect(form).toContain(".theme-form-choice {");
    // The settings pages' browser radios and their label grid leave the create forms' icon choices alone.
    expect(form).toContain('& input[type="radio"]:not(.theme-form-choice > input) {');
    expect(
      fs.existsSync(
        path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "repository", "create", "create.css")
      )
    ).toBe(true);
    expect(read("templates", "base", "component_assets.tmpl")).toContain(
      "/css/components/repository/create/create.css"
    );
    // The theme's boxed create pages are gone, and its rules use Forgejo's classes, not Gitea's new-repo.
    expect(read("styles", "public", "attached.ts")).not.toContain("new.migrate");
    expect(read("styles", "components", "newrepo.ts")).toContain(".page-content.repository.new.repo {");
  });

  it("lays out the release editor as GitHub's New release page with Forgejo's fields and hooks", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const page = read("templates", "repo", "release", "new.tmpl");
    const menu = read("templates", "repo", "release", "tag_menu.tmpl");
    // The tag name field lives in GitHub's tag menu; the rest of Forgejo's form contract stays as it was.
    expect(page).toContain('"Items" "repo/release/tag_menu"');
    expect(menu).toContain('<input id="tag-name" name="tag_name"');
    expect(menu).toContain("data-tag=");
    expect(menu).toContain('ctx.Locale.Tr "repo.tag.create_tag" "%s"');
    for (const hook of [
      'class="page-content repository new release"',
      'id="tag-name-editor"',
      'id="tag-target-selector"',
      'name="tag_target"',
      'id="tag-helper"',
      'id="release-title" name="title"',
      '"TextareaName" "content"',
      '"DropzoneParentContainer" "form"',
      'name="attachment-edit-name-{{.UUID}}"',
      'name="attachment-del-{{.UUID}}"',
      'name="attachment-edit-exturl-{{.UUID}}"',
      'id="attachment-template"',
      'name="attachment-template-new-name"',
      'name="attachment-template-new-exturl"',
      'id="add-external-link"',
      'class="ui mini red button remove-rel-attach" data-id="{{.ID}}" data-uuid="{{.UUID}}"',
      '"Name" "add_tag_msg"',
      '<input type="hidden" name="add_tag_msg" value="false">',
      '"Name" "prerelease"',
      '"Name" "hide_archive_links"',
      'name="tag_only" value="1"',
      'name="draft" value="1"',
      'class="danger button delete-button" data-url="{{$.RepoLink}}/releases/delete" data-id="{{.ID}}" data-modal-id="delete-release"',
      'id="delete-release"',
      "/js/repo-release-editor.js",
    ])
      expect(page, hook).toContain(hook);
    // Remove buttons read their ids from the click target, so they hold text only.
    expect(page).not.toMatch(/remove-rel-attach[^>]*>\s*\{\{svg/);
    const css = read("styles", "pages", "releases.css");
    expect(css).toContain(".theme-release-tag-picker .theme-dropdown-panel {");
    expect(css).toContain("flex-flow: row-reverse wrap-reverse;");
    expect(css).not.toContain(".repository.new.release .target");
  });

  it("shows the issue's branch as GitHub's Development section, last in both issue sidebars", () => {
    const read = (...parts: string[]) =>
      fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "issue", ...parts), "utf-8");
    const field = read("view_content", "sidebar", "branch_selector_field.tmpl");
    expect(field).toContain(
      '<strong>{{template "theme/phrase" dict "Key" "issues.sidebar.development" "Fallback" (ctx.Locale.Tr "discussion.sidebar.reference")}}</strong>'
    );
    expect(field).toContain('<span class="text branch-name gt-ellipsis">');
    expect(field).not.toContain('<div class="divider"></div>');
    const form = read("new_form.tmpl");
    const order = [
      "sidebar/assignees",
      "labels_selector_field",
      "select-project dropdown",
      "select-milestone dropdown",
      "sidebar/branch_selector_field",
    ].map(part => form.indexOf(part));
    expect(order.every(index => index > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("gives each assignee of an issue GitHub's 32px row (#377)", () => {
    expect(fs.readFileSync(path.join(ROOT_DIR, "styles", "pages", "issue-conversation.css"), "utf-8")).toMatch(
      /&\.github-issue-conversation \.assignees > \.selected > \.item \{\s*min-height: 32px;/
    );
  });

  it('names the button for the tabs that do not fit "More", as GitHub does (#380)', () => {
    const tabs = fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "global_header.tmpl"), "utf-8");
    expect(tabs).toContain(
      `style="--theme-tabs-more: '{{template "theme/phrase" dict "Key" "repo.tabs.more" "Fallback" "⋯"}}'"`
    );
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}dark.css`), "utf-8");
    expect(css).toContain("content:var(--theme-tabs-more)");
    // Forgejo's script reserves 38px for its own button; the menu ends early to make room for the wider one.
    expect(css).toContain("width:calc(100% - 80px)");
  });

  it("shows participants at GitHub's size, 20px on an issue and 26px on a pull request, 4px apart", () => {
    // Both installs render Forgejo's own participants template, so the theme files style its markup.
    expect(
      fs.existsSync(path.join(ROOT_DIR, "templates", "repo", "issue", "view_content", "sidebar", "participants.tmpl"))
    ).toBe(false);
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    const list =
      ".page-content.repository.view.issue .issue-content .issue-content-right>.ui.list.tw-flex.tw-flex-wrap";
    // Forgejo's !important tw-my-0.5 tw-mr-1 give 0.125rem above and below and 0.25rem to the right of each avatar.
    expect(css).toContain(
      `${list}{gap:calc(4px - .25rem);padding-top:calc(12px - .125rem);&>a>img.ui.avatar{width:20px;height:20px;display:block}}`
    );
    expect(css).toContain(
      ".page-content.repository.view.issue .issue-content .issue-content-right:has(.select-reviewers-modify)>.ui.list.tw-flex.tw-flex-wrap>a>img.ui.avatar{width:26px;height:26px}"
    );
  });

  it("lists labels on their own line below the meta line for issues and pull requests alike", () => {
    const list = fs.readFileSync(path.join(ROOT_DIR, "templates", "shared", "issuelist.tmpl"), "utf-8");
    expect(list.match(/class="labels-list/g)).toHaveLength(1);
    expect(list.indexOf('<div class="labels-list">')).toBeGreaterThan(
      list.indexOf('class="flex-item-body issue-meta"')
    );
    expect(list).toContain('{{if .Labels}}\n\t\t\t\t\t<div class="labels-list">');
    expect(list).not.toMatch(/themeList "issues"\)? *\.Labels|ne \$\.themeList "issues"/);
    // The theme files no longer flow labels after the title; the page stylesheet lays out their line.
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).not.toContain(".flex-item-title>.labels-list");
    const page = fs.readFileSync(
      path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "pages", "issue-list.css"),
      "utf-8"
    );
    expect(page).toContain("#issue-list .flex-item-main > .labels-list {\n  display: flex;");
    expect(page).toContain("margin-top: 2px;");
  });

  it("draws every issue label as GitHub's IssueLabelToken from one rule per install, 4px apart", () => {
    // GitHub's label token in its lists, sidebars, timeline and labels page: 20px tall, 12px semibold, 8px either side.
    const pages = path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components");
    const component = fs.readFileSync(path.join(pages, "repository", "label", "label.css"), "utf-8");
    const pill = component.slice(
      component.indexOf(".repository-label {"),
      component.indexOf("}\n", component.indexOf(".repository-label {"))
    );
    for (const declaration of ["padding: 0 8px;", "font-size: 12px;", "font-weight: 600;", "line-height: 18px;"])
      expect(pill).toContain(declaration);
    // Forgejo's own label markup, in installs with or without the templates, gets the same size and spacing.
    const theme = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}dark.css`), "utf-8");
    expect(theme).toContain(
      ":is(.ui.label[aria-description],.labels-list .ui.label,.ui.label.scope-parent>.ui.label):not(.scope-parent){padding:0 8px;font-weight:600}"
    );
    expect(theme).toContain("}.labels-list{gap:4px}");
    expect(theme).toContain(".ui.label.scope-parent{border:0}");
    // No page sizes or spaces labels on its own.
    expect(theme.match(/labels-list\{[^}]*gap:/g)).toHaveLength(1);
    for (const sheet of fs.readdirSync(path.join(pages, "pages"))) {
      const css = fs.readFileSync(path.join(pages, "pages", sheet), "utf-8");
      expect(css, sheet).not.toMatch(/\.labels-list \{[^}]*\bgap:/);
      expect(css, sheet).not.toMatch(/\.ui\.labels \.label\b/);
    }
  });

  it("shows reactions as GitHub's pills after the add-reaction button, without a divider, wherever Forgejo renders them", () => {
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    const codeComment = ".repository.view.issue .comment-list .comment-code-cloud .segment.reactions";
    // Forgejo's divider and the button's place, for descriptions, comments and code comments alike. Only Forgejo's own
    // partial, which renders the button last, is reordered: the template pack's renders it first.
    expect(css).toContain(
      `.repository .segment.reactions,${codeComment}{flex-wrap:wrap;align-items:center;gap:4px;border-top:0!important;&>.select-reaction>.menu{inset-inline:0 auto!important}&>.select-reaction:not(:first-child){order:-1}}`
    );
    expect(css).not.toMatch(/reactions[^{}]*\{[^{}]*&>\.select-reaction\{order/);
    const partial = fs.readFileSync(
      path.join(DIST_DIR, "forgejo", "templates", "repo", "issue", "view_content", "reactions.tmpl"),
      "utf-8"
    );
    const segment = partial.indexOf('<div class="ui attached segment reactions"');
    const button = partial.indexOf('{{template "repo/issue/view_content/add_reaction"');
    const pills = partial.indexOf("{{range $key, $value := .Reactions}}");
    expect(segment).toBeGreaterThanOrEqual(0);
    expect(button).toBeGreaterThan(segment);
    expect(pills).toBeGreaterThan(button);
    expect(partial.match(/repo\/issue\/view_content\/add_reaction/g)).toHaveLength(1);
    // The list stays inert until hover so the browser does not request the avatars at page load.
    const reaction = partial.slice(pills);
    expect(reaction).toContain("data-reaction-users");
    expect(reaction).toMatch(/<template>[\s\S]*ctx\.AvatarUtils\.Avatar[\s\S]*<\/template>/);
    expect(reaction).toContain('href="{{.HomeLink}}"');
    expect(reaction).toContain("{{.DisplayName}}");
    expect(reaction).toContain('Eval (len $value) "-" $value.GetMoreUserCount');
    expect(reaction).toContain("{{range slice $value 0 $shown}}");
    expect(reaction).not.toContain("data-tooltip-content");
    expect(reaction).not.toContain("title=");
    // Forgejo's script takes the first a[data-reaction-content] in the row as the user's reaction, so the picker that
    // now precedes the pills offers its emoji as divs.
    const picker = fs.readFileSync(
      path.join(DIST_DIR, "forgejo", "templates", "repo", "issue", "view_content", "add_reaction.tmpl"),
      "utf-8"
    );
    expect(picker).toContain('<div class="item reaction" data-tooltip-content="{{$value}}"');
    expect(picker).not.toMatch(/<a[^>]*data-reaction-content/);
    expect(css).toContain(".repository .segment.reactions .select-reaction:not(.active) a{display:flex}");
    // 28px pills with 8px sides and 12px medium text instead of Forgejo's 40px tabs.
    expect(css).toContain(
      `.repository .segment.reactions .ui.label.comment-reaction-button,${codeComment} .ui.label{height:28px;color:var(--color-text);border-radius:9999px;gap:4px;font-size:12px;font-weight:500;line-height:18px;border:1px solid var(--color-light-border)!important;padding:0 8px!important}`
    );
    // The signed-in user's own reaction keeps Forgejo's accent background and gets GitHub's accent border.
    expect(css).toContain(
      `.repository .segment.reactions .ui.label.basic.primary,${codeComment} .ui.label.basic.primary{border-color:var(--github-borderColor-accent-emphasis)!important;color:var(--color-text)!important}`
    );
    expect(css).not.toContain(".segment.reactions .ui.ui.ui.label");
    // 24px below a description, 12px below a comment, 16px above the bottom; an open edit form keeps its own padding.
    expect(css).toContain(
      ".repository .comment .comment-container>.ui.attached.segment.comment-body:not(:has(>.edit-content-zone:not(.tw-hidden))):has(+.ui.attached.segment.reactions){padding-bottom:0}"
    );
    expect(css).toContain(".repository .comment .comment-container>.segment.reactions{padding:12px 16px 16px}");
    expect(css).toContain(".repository .comment.first .comment-container>.segment.reactions{padding-top:24px}");
    expect(css).toContain(".repository .ui.dropdown.select-reaction>a.add-reaction{");
    // The template pack's conversation styles no longer restyle the row or the button over the theme.
    const conversation = fs.readFileSync(
      path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "pages", "issue-conversation.css"),
      "utf-8"
    );
    expect(conversation).not.toContain("& > .reactions {");
    expect(conversation).not.toContain("& .select-reaction > .add-reaction");
    expect(conversation).toContain("& .conversation-body-actions .ui.dropdown.select-reaction > .menu {");
  });

  it("draws a comment's menu as GitHub's ActionMenu and gives its author GitHub's quick-edit pencil on issues", () => {
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    // Forgejo 17 renders the menu as its own <details class="dropdown">; the theme stylesheet styles that markup, so
    // installs without the templates get it too, and nothing targets Gitea's old .context-dropdown any more.
    expect(css).not.toContain("context-dropdown");
    const menu = css.slice(css.indexOf(".comment-header-right>details.dropdown{"));
    expect(menu).toContain("--dropdown-item-min-height:32px;--dropdown-padding-inline:8px;");
    expect(menu).toContain("&[open]>summary{background:var(--github-control-transparent-bgColor-active)}");
    expect(menu).toContain(
      "&>.content{background:var(--color-menu);width:max-content;min-width:192px;box-shadow:var(--github-shadow-floating-small);border:0;border-radius:12px;margin-top:4px;padding:8px;"
    );
    // GitHub's divider between "Quote reply" and "Reference in a new issue", which Forgejo's list does not have.
    expect(menu).toContain('&>ul>li:has(>.reference-issue):before{content:"";display:block}');
    // Each of Forgejo's rows gets its Octicon from its action, so the rows keep their own click targets.
    for (const row of [
      "[data-clipboard-text-type=url]",
      "[data-clipboard-target]",
      ".quote-reply",
      ".reference-issue",
      ".edit-content",
      ".delete-comment",
      '[href*="/report_abuse?"]',
    ]) {
      expect(menu).toContain(`&${row}:before{mask-image:url(`);
    }
    expect(menu).toContain(
      "&>ul>li>.delete-comment{color:var(--color-red);&:before{background:currentColor}&:hover{background:var(--github-control-danger-bgColor-hover);color:var(--github-control-danger-fgColor-hover)}"
    );

    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, "templates", ...parts), "utf-8");
    const edit = read("repo", "issue", "view_content", "edit_button.tmpl");
    // Forgejo's own .edit-content action, for the author only, never on a pull request or in an archived repository.
    expect(edit).toContain(
      "{{if and .ctxData.IsSigned (not .ctxData.Repository.IsArchived) (not .ctxData.Issue.IsPull) .IsCommentPoster}}"
    );
    expect(edit).toContain('class="theme-icon-button theme-icon-button-small edit-content"');
    expect(edit).toContain('data-tooltip-placement="bottom">{{svg "octicon-pencil" 16}}</button>');
    // Right before the menu, on the description and on every comment.
    const pencil = '{{template "repo/issue/view_content/edit_button" dict "ctxData" $ "IsCommentPoster"';
    const menuCall = '{{template "repo/issue/view_content/context_menu" dict "ctxData" $ "item"';
    for (const [file, poster] of [
      [read("repo", "issue", "view_content.tmpl"), "$.IsIssuePoster"],
      [read("repo", "issue", "view_content", "comments.tmpl"), "(and $.IsSigned (eq $.SignedUserID .PosterID))"],
    ]) {
      expect(file.split(pencil)).toHaveLength(2);
      const call = `${pencil} ${poster}}}`;
      expect(file).toContain(call);
      expect(
        file
          .slice(file.indexOf(call) + call.length)
          .trimStart()
          .startsWith(menuCall)
      ).toBe(true);
    }
  });

  it("shows a row's tracked time and comment count in GitHub's muted 12px text", () => {
    const list = fs.readFileSync(path.join(ROOT_DIR, "templates", "shared", "issuelist.tmpl"), "utf-8");
    expect(list).toContain('{{svg "octicon-comment" 16}}{{.NumComments}}');
    // Forgejo's .text.grey forces --color-text-light, the default text colour here, so the row redefines it.
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).toContain(
      " #issue-list>.flex-item .flex-item-trailing{--color-text-light:var(--color-text-light-1);font-size:12px}"
    );
    // Forgejo's own row keeps them in the title line.
    expect(css).toContain(" #issue-list .flex-item-header>.flex-item-trailing{margin-right:32px}");
  });

  it("centres a row's trailing column beside the row like GitHub's, below the labels on a phone", () => {
    const list = fs.readFileSync(path.join(DIST_DIR, "forgejo", "templates", "shared", "issuelist.tmpl"), "utf-8");
    // Its own column after the row's main part, no longer in the title line.
    const header = list.slice(
      list.indexOf('<div class="flex-item-header">'),
      list.indexOf('<div class="flex-item-body')
    );
    expect(header).not.toContain("flex-item-trailing");
    expect(list.indexOf('<div class="flex-item-trailing">')).toBeGreaterThan(list.indexOf('<div class="labels-list">'));
    const page = fs.readFileSync(
      path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "pages", "issue-list.css"),
      "utf-8"
    );
    expect(page).toContain("#issue-list > .flex-item > .flex-item-trailing {\n  align-self: center;\n  gap: 8px;\n}");
    expect(page).toContain("grid-template-columns: auto minmax(0, 1fr);");
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).not.toContain(">.flex-item-header>.flex-item-trailing{margin-right:0}");
    expect(css).not.toContain(".flex-item-trailing{flex:0 0 auto");
  });

  it("highlights the whole Open or Closed filter on hover without underlining the label and count (#323)", () => {
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    const list = css.slice(css.indexOf(":is(.github-issues,.github-pull-list)"));
    const tab = list.slice(list.indexOf("& .switch>.item{"), list.indexOf("& .switch>.item.active{"));
    expect(tab).toContain("margin:0");
    expect(tab).toContain("padding:0 8px");
    expect(tab).toContain("min-height:30px");
    expect(tab).toContain("text-decoration:none");
    expect(tab).toContain("&:hover{background:var(--github-control-transparent-bgColor-hover)}");
    const page = fs.readFileSync(
      path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "pages", "issue-list.css"),
      "utf-8"
    );
    expect(page).toContain(".issue-list-toolbar .issue-state-count {\n  min-width: 32px;\n  font-weight: 600;");
  });

  it("colours and underlines a row's title on hover like GitHub's (#218)", () => {
    const list = fs.readFileSync(path.join(ROOT_DIR, "templates", "shared", "issuelist.tmpl"), "utf-8");
    // Forgejo's tw-no-underline forces the underline off with !important; the templates leave it out, so Forgejo's
    // own a:hover underlines the title.
    expect(list).toContain('<a class="issue-title" href=');
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).toContain(" #issue-list .flex-item-title>a.issue-title:hover{color:var(--github-fgColor-accent)}");
  });

  it("shows no avatar in a row's meta line, as GitHub's, unless the admin's switch shows Refined GitHub's (#217)", () => {
    const dist = (...parts: string[]) => fs.readFileSync(path.join(DIST_DIR, "forgejo", ...parts), "utf-8");
    const list = dist("templates", "shared", "issuelist.tmpl");
    // A real poster's link carries a 14px avatar before the name's span; imported and deleted authors have none.
    expect(list).toContain(
      '{{$author = HTMLFormat `<a class="author" href="%s">%s<span>%s</span></a>` .Poster.HomeLink (ctx.AvatarUtils.Avatar .Poster 14 "theme-list-avatar") .Poster.GetDisplayName}}'
    );
    expect(list.match(/<span class="author"><span>%s<\/span><\/span>/g)).toHaveLength(2);
    expect(list.match(/theme-list-avatar/g)).toHaveLength(1);
    // Hidden unless --custom-list-avatars holds a display value: no box, no space, and, lazy, never fetched.
    const page = dist("public", "assets", "css", "components", "pages", "issue-list.css");
    const rules = page.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
    expect(rules).toContain(
      "#issue-list .author > img.theme-list-avatar { " +
        "display: var(--custom-list-avatars, none); width: 14px; height: 14px; margin: 0 4px 0 0; " +
        "vertical-align: text-bottom !important; }"
    );
    // No default of its own: loaded after custom/header.tmpl, it would override the admin's :root.
    expect(rules).not.toMatch(/--custom-list-avatars\s*:/);
    // The space is the avatar's margin, not a gap that would stay when it is hidden.
    expect(rules).not.toMatch(/\.author\s*\{[^}]*gap/);
    expect(rules.match(/!important/g)).toHaveLength(1);
    // The size-limited theme files stay as they were.
    for (const theme of fs.readdirSync(DIST_DIR).filter(name => /^theme-.+\.css$/.test(name)))
      expect(fs.readFileSync(path.join(DIST_DIR, theme), "utf-8"), theme).not.toContain("list-avatar");
    // The avatar is Forgejo's own helper's, with its size setting, not hand-written markup; that helper's
    // .tw-align-middle utility is why the alignment above needs its one !important.
    expect(list).not.toContain("<img");
  });

  it("shows a pull request row's tasks as GitHub's ring before the checks, and underlines its author and tally", () => {
    const dist = (...parts: string[]) => fs.readFileSync(path.join(DIST_DIR, "forgejo", ...parts), "utf-8");
    const list = dist("templates", "shared", "issuelist.tmpl");
    const tasks = list.indexOf('<span class="issue-meta-tasks">');
    // A pull request's tasks come before its checks; an issue row keeps Forgejo's checklist, as GitHub's has no tasks.
    expect(tasks).toBeGreaterThan(list.indexOf("{{if .IsPull}}"));
    expect(tasks).toBeLessThan(list.indexOf('<span class="issue-meta-checks">'));
    expect(list).toContain('{{template "components/common/progress/ring" dict "Done" $tasksDone "Total" $tasks}}');
    expect(list).toContain(
      '"Key" "issues.list.tasks" "Count" $tasks "Done" $tasksDone "Fallback" (print $tasksDone " / " $tasks)'
    );
    // An issue's checklist is rendered empty without tasks: it is the issue's tasks cell in the compact density.
    expect(list).toMatch(
      /\{\{if not \.IsPull\}\}\s*<span class="checklist flex-text-inline">\s*\{\{- if gt \$tasks 0 -\}\}/
    );
    expect(list.match(/<progress /g)).toHaveLength(1);
    // The ring: a pie inside a ring with GitHub's gap at the top, or a check in a circle once all tasks are done.
    const ring = dist("templates", "components", "common", "progress", "ring.tmpl");
    expect(ring).toContain('{{- $left := Eval 100 "-" .Done "*" 100 "/" .Total -}}');
    expect(ring).toContain('stroke-dashoffset="{{Eval $left "+" 8}}"');
    expect(ring.match(/\{\{- if \.Done -\}\}/g)).toHaveLength(2);
    expect(ring).toContain('class="theme-progress-ring theme-progress-ring-done"');
    expect(ring).toContain('<path transform="rotate(-90 8 8)"');
    const progress = dist("public", "assets", "css", "components", "common", "progress", "progress.css");
    expect(progress).toContain(".theme-progress-ring-arc {\n  stroke-width: 15;\n  stroke-linecap: round;");
    // The templates' meta line is styled by its page stylesheet; the theme files keep only what Forgejo's markup has.
    expect(dist("templates", "base", "component_assets.tmpl")).toContain("/css/components/pages/issue-list.css");
    const page = dist("public", "assets", "css", "components", "pages", "issue-list.css");
    expect(page).toContain("text-decoration: underline dotted;\n  text-underline-offset: 2px;");
    expect(page).toContain(
      ".issue-meta-checks .commit-status-count {\n  text-decoration: underline;\n  text-underline-offset: 2px;\n}"
    );
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).toContain('#issue-list .issue-meta .index:after{content:" ·"}');
    expect(css).not.toContain("issue-meta-event");
    expect(css).not.toContain("issue-meta-checks");
    // GitHub's wording counts the tasks; the templates pack keeps Forgejo's word-free "1 / 3".
    const wording = fs.readFileSync(
      path.join(DIST_DIR, "github-wording", "templates", "theme", "phrase.tmpl"),
      "utf-8"
    );
    expect(wording).toContain('{{.Done}}{{" of "}}{{.Count}}{{" tasks"}}');
    expect(wording).toContain('eq .Key "issues.list.tasks_done"');
  });

  it("lays out the rest of a list row like GitHub's: update, checks, milestone and the trailing column", () => {
    const dist = (...parts: string[]) => fs.readFileSync(path.join(DIST_DIR, "forgejo", ...parts), "utf-8");
    const list = dist("templates", "shared", "issuelist.tmpl");
    const at = (part: string) => list.indexOf(part);
    // "opened 2 weeks ago · Updated yesterday", in the event's place instead of a history icon at the end.
    expect(list).toContain(
      '"Key" "issues.list.updated" "When" .UpdatedUnix "Now" $.PageStartTime "Fallback" (ctx.Locale.Tr "issues.updated" (DateUtils.TimeSince .UpdatedUnix))'
    );
    expect(at('<span class="issue-meta-updated">')).toBeGreaterThan(at('<span class="issue-meta-event'));
    expect(at('<span class="issue-meta-updated">')).toBeLessThan(at('<span class="issue-meta-tasks">'));
    expect(list).not.toContain("octicon-history");
    // The milestone follows the checks with a 16px icon.
    expect(at('<a class="milestone')).toBeGreaterThan(at('<span class="issue-meta-checks">'));
    expect(list).toContain('{{svg "octicon-milestone" 16}}');
    // The comment count comes before the assignees.
    expect(at('{{svg "octicon-comment" 16}}')).toBeLessThan(at("range .Assignees"));
    // The ring's pie is a faint wash, as GitHub's.
    const progress = dist("public", "assets", "css", "components", "common", "progress", "progress.css");
    expect(progress).toContain(".theme-progress-ring-pie {\n  opacity: 0.25;");
    const page = dist("public", "assets", "css", "components", "pages", "issue-list.css");
    expect(page).toContain("--color-thin-red: var(--github-bgColor-danger-emphasis);");
    expect(page).toContain(".issue-meta-checks .commit-status {\n  width: 16px;\n  height: 16px;\n}");
    expect(page).toContain(".milestone > span {\n  text-decoration: underline dotted;");
  });

  it("words a list row's review and dates like GitHub's, without the base branch, every separator 4px apart", () => {
    const dist = (...parts: string[]) => fs.readFileSync(path.join(DIST_DIR, "forgejo", ...parts), "utf-8");
    const list = dist("templates", "shared", "issuelist.tmpl");
    const at = (part: string) => list.indexOf(part);
    // One review decision between the tasks and the checks: changes requested, else approved, else Forgejo's waiting.
    const review = list.slice(at("{{$reject := call $approvalCounts"), at('<span class="issue-meta-checks">'));
    expect(at("{{$reject := call $approvalCounts")).toBeGreaterThan(at('<span class="issue-meta-tasks">'));
    // One element, rendered empty without a decision for the compact review cell: the meta line shows the text, the
    // compact cell the icon with the text as its tooltip.
    expect(review).toMatch(/<span class="issue-meta-review">\s*\{\{- if gt \$reject 0 -\}\}/);
    expect(review).toContain('"Key" "pulls.review.changes_requested"');
    expect(review).toContain("{{- else if gt $approve 0 -}}");
    expect(review).toContain('"Key" "pulls.review.approved"');
    expect(review).toContain("{{- else if gt $waiting 0 -}}");
    expect(review.match(/<span class="issue-meta-review-text">/g)).toHaveLength(3);
    for (const icon of [
      '{{svg "octicon-file-diff" 16}}',
      '{{svg "octicon-check" 16}}',
      '{{svg "octicon-dot-fill" 16}}',
    ])
      expect(review).toContain(icon);
    expect(list.match(/call \$approvalCounts/g)).toHaveLength(3);
    for (const gone of ['class="approvals', 'class="rejects', 'class="waiting', "issue-meta-branch", "double-chevron"])
      expect(list).not.toContain(gone);
    // The project, due date and conflicting files stay.
    for (const kept of ['class="project', 'class="due-date', 'class="conflicting']) expect(list).toContain(kept);
    // The phrases render the event's and the update's dates, so GitHub's wording can say "opened on Oct 28".
    expect(list).toContain(
      '"Author" $author "When" .GetLastEventTimestamp "Now" $.PageStartTime "Fallback" $forgejoEvent'
    );
    const wording = fs.readFileSync(
      path.join(DIST_DIR, "github-wording", "templates", "theme", "phrase.tmpl"),
      "utf-8"
    );
    expect(wording).toContain(
      '{{" opened "}}{{if .When.AsTime.Before (.Now.AddDate 0 0 -30)}}{{"on "}}{{if ne .When.AsTime.Year .Now.Year}}{{HTMLFormat `<absolute-date year="numeric"'
    );
    expect(wording).toContain(
      '{{"Updated "}}{{if .When.AsTime.Before (.Now.AddDate 0 0 -30)}}{{"on "}}{{if ne .When.AsTime.Year .Now.Year}}{{HTMLFormat `<absolute-date year="numeric"'
    );
    // Every part of the meta line after the first starts with a "·", 4px from what is on either side.
    const page = dist("public", "assets", "css", "components", "pages", "issue-list.css");
    expect(page).toContain("#issue-list .issue-meta {\n  gap: 0 4px;\n}");
    expect(page).toContain("#issue-list .issue-meta > .issue-meta-lead {\n  display: contents;\n}");
    expect(page).toContain('#issue-list .issue-meta .index::after {\n  content: "·";\n  margin-left: 4px;\n}');
    expect(list).toContain('<span class="issue-meta-lead">');
    // Stylesheets only: Forgejo's own row has its author link right in the first span, after the index (#216).
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).toContain(
      "#issue-list .issue-meta>span:first-child>a:not(.index){text-underline-offset:2px;text-decoration:underline dotted}"
    );
    // The templates' row nests its author deeper, so the rule leaves it to the page stylesheet.
    expect(list).toMatch(
      /<span class="issue-meta-lead">\s*<a class="index"[^]*?<\/a>[^<]*<span class="issue-meta-event/
    );
    // The author is dotted with GitHub's wording and with Forgejo's sentence, whose link has no class (#216).
    expect(page).toContain(
      "#issue-list .issue-meta .issue-meta-event a {\n  color: inherit;\n  text-decoration: underline dotted;\n  text-underline-offset: 2px;\n}"
    );
  });

  it("shows a title change as GitHub does, in a muted event sentence with an underlined time", () => {
    const comments = fs.readFileSync(
      path.join(ROOT_DIR, "templates", "repo", "issue", "view_content", "comments.tmpl"),
      "utf-8"
    );
    // GitHub's "changed the title ~old~ new" with the add-on, Forgejo's sentence without it, in the same markup.
    expect(comments).toContain(
      '{{template "theme/phrase" dict "Key" "issues.event.change_title" "Old" (HTMLFormat `<b><strike>%s</strike></b>` $oldTitle) "New" (HTMLFormat `<b>%s</b>` $newTitle) "Time" $createdStr "Fallback" (ctx.Locale.Tr "repo.issues.change_title_at" $oldTitle $newTitle $createdStr)}}'
    );
    const english = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, "locales", "en-US.json"), "utf-8"));
    expect(english["issues.event.change_title"]).toBe("changed the title {old} {new} {time}");
    // Both installs: the titles in the sentence's weight, the sentence muted although Forgejo's .text.grey forces
    // --color-text-light, and every event's time underlined and kept on one line.
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).toContain("&:has(>.badge>.octicon-pencil)>.text b{font-weight:inherit}");
    expect(css).toContain(
      ">.text.grey.muted-links{--color-text-light:var(--color-text-light-1);& b,& b a{color:var(--color-text)}& a:has(relative-time){text-decoration:underline}& relative-time{white-space:nowrap}}"
    );
  });

  it("shows a reviewer's avatar beside the name, as in every other event, where the page has no gutter (#363)", () => {
    const comments = fs.readFileSync(
      path.join(ROOT_DIR, "templates", "repo", "issue", "view_content", "comments.tmpl"),
      "utf-8"
    );
    const events = comments.split('<div class="timeline-item event"').slice(1);
    expect(events.length).toBeGreaterThan(20);
    for (const event of events) {
      const row = event.slice(0, event.indexOf('<span class="text grey muted-links">'));
      expect(row).not.toContain("timeline-avatar");
    }
    const avatar = '{{template "shared/user/avatarlink" dict "user" .Poster}}';
    for (const icon of ['(printf "octicon-%s" .Review.Type.Icon)', '"octicon-x" 16}}</span>'])
      expect(comments.slice(comments.indexOf(icon)).split('<span class="text grey')[0]).toContain(avatar);
  });

  it("lays out a timeline event as GitHub's in both installs, the templates only placing it on their line", () => {
    // GitHub's row: a 32px badge 8px down, 21px lines from 13px down, 8px below, at least 48px; a second line starts
    // under the 16px avatar because the badge is out of the flow. An event starts on the timeline line, so its badge
    // is centred on it 15px before the event.
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).toContain(
      "&.event{min-height:48px;padding:13px 0 8px 23px;&>.badge{width:32px;height:32px;margin:-5px 0 0;position:absolute;inset-inline-start:-15px}&>a.avatar>img.ui.avatar{width:16px;height:16px;margin-inline-end:4px}&>.text{vertical-align:baseline;line-height:21px}"
    );
    // In Forgejo's own layout a review's 40px avatar sits in the gutter 72px before the event, centred on the badge,
    // from the sentence's line rather than the event's edge, with or without the review's comment.
    expect(css).toContain("&>.timeline-avatar{margin-top:-9px;inset-inline-start:-72px}");
    expect(css).not.toMatch(/\.timeline-avatar\{top:4px\}/);
    // The issue page only moves the row onto its own line, 20px in; sizes, colours, the time and the badge are the
    // theme's.
    const page = fs.readFileSync(
      path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "pages", "issue-conversation.css"),
      "utf-8"
    );
    const event = page.slice(
      page.indexOf("& .comment-list .timeline-item.event {"),
      page.indexOf("& .comment.first {")
    );
    expect(event).toContain("--timeline-entry-start: 20px;\n      margin-block: 0;\n      padding-left: 24px;");
    for (const moved of [
      "min-height",
      "line-height",
      "relative-time",
      "width: 32px",
      "& > a.avatar",
      "display: flex",
      "& > .badge",
    ])
      expect(event).not.toContain(moved);
    expect(page).not.toContain(".timeline-item > .text.grey.muted-links");
  });

  it("ends the timeline at the last entry without a divider above the editor in both installs", () => {
    // GitHub's line: each entry draws it down its full height, 2px wide, and the entries touch. Badges, avatars and
    // boxes paint over it, and it ends at the last entry, before #insert-timeline. Forgejo's own line
    // on the timeline would run on behind the merge box and the comment form.
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).toContain(
      '& .timeline{--timeline-line-start:16px;&:before{display:none}&>.timeline-item{--timeline-entry-start:16px;margin-inline-start:var(--timeline-entry-start)}&>.timeline-item-group{--timeline-entry-start:0px;&>.timeline-item{margin-inline-start:var(--timeline-line-start)}}&>:is(.timeline-item,.timeline-item-group):not([id=insert-timeline]~*):before{content:"";inset-inline-start:calc(var(--timeline-line-start) - var(--timeline-entry-start));background-color:var(--color-timeline);z-index:-1;width:2px;position:absolute;top:0;bottom:0}'
    );
    expect(css).not.toContain("&>[id=insert-timeline]{");
    expect(css).toContain("&>.timeline-item.comment:has(+[id=insert-timeline]){padding-bottom:0}");
    expect(css).toContain("& .timeline-item-group{position:relative}");
    expect(css).not.toContain("calc(100% - 62px)");
    // Forgejo's commit badge is centred on that line too.
    expect(css).toContain(".badge.badge-commit{margin-inline:-31px 6px}");
    // The templates draw no line of their own: they only place it, 16px inside the comment boxes, 20px on an issue.
    const page = (name: string) =>
      fs.readFileSync(path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "pages", name), "utf-8");
    const conversation = page("issue-conversation.css");
    const review = page("pull-review.css");
    for (const css of [conversation, review]) {
      expect(css).not.toMatch(/timeline-item[^{]*::?(before|after)/);
      expect(css).not.toContain("--rail");
    }
    expect(conversation).toMatch(/& \.comment\.form:not\(\.theme-comment-edit\) \{[^}]*margin-top: 20px;/);
    expect(conversation).toContain("& .ui.timeline {\n    --timeline-line-start: 16px;\n  }");
    expect(conversation).toContain("& .ui.timeline {\n      --timeline-line-start: 20px;\n    }");
    expect(conversation).toContain("& .ui.timeline > .timeline-item.comment {\n    --timeline-entry-start: 0px;");
  });

  it("links a milestone or project in an event in the sentence's weight and underlined, as GitHub does", () => {
    // Forgejo's translations put the link in <b>; people in other events stay bold, as on GitHub.
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).toContain(
      "&:has(>.badge>:is(.octicon-milestone,.octicon-project))>.text b{font-weight:inherit;& a{text-decoration:underline}}"
    );
  });

  it("shows the names in branch and reference events as GitHub's ref pill", () => {
    // GitHub's .commit-ref: .85em/1.8 monospace, 0 4px, 6px radius, muted text on the accent-muted background.
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(css).toContain(
      "&:has(>.badge>.octicon-git-branch)>.text b{border-radius:var(--border-radius);background-color:var(--github-bgColor-accent-muted);color:var(--color-text-light-1);font:.85em/1.8 var(--fonts-monospace);white-space:nowrap;padding:0 4px;display:inline-block}"
    );
  });

  it("decides a pull request's merge state once and lets the merge box read it", () => {
    const pull = fs.readFileSync(
      path.join(ROOT_DIR, "templates", "repo", "issue", "view_content", "pull.tmpl"),
      "utf-8"
    );
    // Each flag Forgejo decides the merge by is read once, in the chain that sets $state or $blocker.
    for (const flag of [
      ".Issue.PullRequest.HasMerged",
      ".Issue.IsClosed",
      ".IsPullFilesConflicted",
      ".IsPullWorkInProgress",
      ".Issue.PullRequest.IsChecking",
      ".Issue.PullRequest.IsAncestor",
      ".IsBlockedByApprovals",
      ".IsBlockedByRejection",
      ".IsBlockedByOfficialReviewRequests",
      ".IsBlockedByOutdatedBranch",
      ".IsBlockedByChangedProtectedFiles",
    ])
      expect(pull.split(flag).length - 1, flag).toBe(1);
    expect(pull.match(/\.RequiredStatusCheckState\.IsError/g)).toHaveLength(1);
    expect(pull.match(/\.RequiredStatusCheckState\.IsSuccess/g)).toHaveLength(1);
    expect(pull.match(/\{\{\$state := /g)).toHaveLength(1);
    expect(pull.match(/\{\{\$blocker := /g)).toHaveLength(1);
    for (const state of ["merged", "closed", "conflict", "broken", "draft", "checking", "ancestor", "mergeable"])
      expect(pull.split(`{{$state = "${state}"}}`).length - 1, state).toBe(1);
    // The header's status icon is one decision, its tone, icon and size together, read from the state and the blocker.
    expect(pull).toContain(
      '{{template "components/common/status-icon/status-icon" dict "Class" "github-pull-overview-icon" "Tone" $tone "Icon" $icon "Size" $iconSize}}'
    );
    for (const variable of ["$tone", "$icon", "$iconSize"])
      expect(pull.split(`{{${variable} := `).length - 1, variable).toBe(1);
    expect(pull).not.toContain("$colour");
    expect(pull).not.toContain(".IsFilesConflicted");
    expect(pull.indexOf("{{$state := ")).toBeLessThan(pull.indexOf('<section id="pull-overview"'));
  });

  it("aligns the pull request tabs, overview and conversation with avatars inside the comment headers", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(DIST_DIR, "forgejo", ...parts), "utf-8");
    const tabs = read("templates", "repo", "pulls", "tab_menu.tmpl");
    for (const page of ["Conversation", "Commits", "Files"])
      expect(tabs).toContain(`{{if .PageIsPull${page}}}aria-current="page"{{end}}`);
    expect(tabs).toContain('{{ctx.Locale.Tr "user.overview"}}');
    expect(tabs).not.toContain(".NumComments");
    expect(tabs).toContain('href="{{.Issue.Link}}#pull-checks"');
    expect(tabs).toContain("(not .Repository.IsArchived) (not .Issue.IsClosed) (not .Issue.PullRequest.HasMerged)");
    expect(tabs).toContain("(or .LatestCommitStatus .MissingRequiredChecks)");
    expect(tabs).toContain('Eval $count "+" (len .MissingRequiredChecks)');
    expect(tabs).toContain("{{if or .LatestCommitStatus .MissingRequiredChecks}}");
    expect(tabs).toMatch(/\/js\/pull-favicon\.js\?v=[a-f0-9]{10}" defer/);
    expect(tabs).toContain('data-state="{{if .LatestCommitStatus}}{{.LatestCommitStatus.State}}{{end}}"');
    expect(tabs).toContain("{{if .MissingRequiredChecks}}data-missing-checks{{end}}");
    const css = read("public", "assets", "css", "components", "pages", "pull-review.css");
    expect(css).toContain("background: var(--github-underlineNav-borderColor-active);");
    expect(css).toMatch(/& \.github-pull-overview \{[^}]*margin: 0 0 16px;/);
    // The shared conversation layout already places avatars inside the header at every width.
    expect(css).not.toMatch(/\.timeline-avatar|\.inline-timeline-avatar|\.issue-content-left > \.ui\.timeline/);
  });

  it("opens a pull request's conversation with GitHub's overview, reusing Forgejo's merge controls", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const css = read("styles", "pages", "pull-review.css");
    // The merge box at the end of the timeline is gone, and so are its rules.
    expect(css).not.toMatch(/\.merge\.box|pull-merge-actions|commit-status-hide-checks|pull-merge-checks/);
    expect(read("styles", "pages", "pull-request.css")).not.toContain("pull-merge-actions");
    expect(read("components", "common", "menu", "menu.css")).not.toMatch(/\.merge\.box|merge-section/);
    // The header is one wrapping row. The text's track grows into the room the controls leave and shrinks to 200px
    // before they move, together, to a row of their own, so text never sits under a control. The box's own width
    // decides, not a breakpoint.
    const rule = (selector: string) => css.split(`\n  & ${selector} {`)[1]?.split("\n  }")[0] ?? "";
    expect(rule(".github-pull-overview-header")).toMatch(/display: flex;\s*flex-wrap: wrap;/);
    expect(rule(".github-pull-overview-summary")).toMatch(/flex: 1 1 200px;\s*min-width: 0;/);
    expect(rule(".github-pull-overview-actions")).toMatch(/display: flex;\s*flex: none;/);
    expect(css).not.toMatch(/grid-template-areas|@container|minmax\(240px/);
    // Forgejo's merge form's wrappers are display: contents, so its parts are controls of the group. The group opens
    // up while the form shows its notice of a scheduled merge, the reason's line under the title, or its opened
    // form, a row of its own.
    expect(css).toMatch(
      /& :is\(\.github-pull-overview-merge, \.github-pull-overview-merge > div\),\s*& \.github-pull-overview-actions:has\(\.ui\.info\.message, form\.ui\.form\) \{\s*display: contents;/
    );
    expect(css).toMatch(/& \.github-pull-overview-merge \.ui\.info\.message \{\s*order: 1;\s*flex: 0 0 100%;/);
    expect(css).toMatch(/& \.github-pull-overview-merge form\.ui\.form \{\s*order: 2;\s*flex: 0 0 100%;/);
    // The merge menu hangs from its caret from 768px wherever Forgejo's merge form is (the shared rule). In the
    // overview, where the caret sits at the right, it does on a phone too; in Forgejo's own merge box it stays on the
    // group's left edge there.
    const theme = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}light.css`), "utf-8");
    expect(theme).toContain(
      ".repository.view.issue .merge-button>.ui.dropdown.icon.button{@media (width>=768px){position:relative;"
    );
    expect(css).toMatch(
      /@media \(max-width: 767\.98px\) \{\s*& \.github-pull-overview-header \.merge-button > \.ui\.dropdown\.icon\.button \{\s*position: relative;\s*& > \.menu \{\s*inset: calc\(100% \+ 1px\) -1px auto auto;/
    );
    const content = read("templates", "repo", "issue", "view_content.tmpl");
    // The overview comes first and replaces the merge box at the end of the timeline.
    expect(content.match(/\{\{template "repo\/issue\/view_content\/pull" \.\}\}/g)).toHaveLength(1);
    expect(content.indexOf('{{template "repo/issue/view_content/pull" .}}')).toBeLessThan(
      content.indexOf('<div class="ui timeline">')
    );
    const pull = read("templates", "repo", "issue", "view_content", "pull.tmpl");
    expect(pull).not.toContain("timeline-item comment merge box");
    const header = pull.slice(pull.indexOf('<div class="github-pull-overview-header">'), pull.indexOf("</section>"));
    const actions = header.slice(header.indexOf('<div class="github-pull-overview-actions">'));
    // Forgejo's Vue merge form mounts by id, its WIP toggle binds .toggle-wip buttons, its update script the first
    // .update-button and its delete modal .delete-button: each is on the page once, in the header.
    for (const control of [
      'id="pull-request-merge-form"',
      'class="toggle-wip"',
      'class="delete-button ui button"',
      "window.config.pageData.pullRequestMergeForm = mergeForm;",
    ]) {
      expect(pull.split(control).length - 1, control).toBe(1);
      expect(actions, control).toContain(control);
    }
    // The details show the update row only when the header does not offer the update.
    expect(pull).toContain(
      '{{if ne $next "update"}}{{template "repo/issue/view_content/update_branch_by_merge" $}}{{end}}'
    );
    expect(actions).toContain('{{template "repo/issue/view_content/update_branch_buttons" $}}');
    expect(read("templates", "repo", "issue", "view_content", "update_branch_by_merge.tmpl")).toContain(
      '{{template "repo/issue/view_content/update_branch_buttons" $}}'
    );
    expect(read("templates", "repo", "issue", "view_content", "update_branch_buttons.tmpl")).toContain(
      '<div class="ui buttons update-button">'
    );
    // Resolve conflicts leads to Forgejo's instructions, named in the tooltip and without the wording add-on.
    expect(actions).toContain('{{$instructions := ctx.Locale.Tr "repo.pulls.cmd_instruction_hint"}}');
    expect(actions).toContain(
      '<a class="ui button" href="#pull-merge-instructions" data-pull-overview-reveal title="{{$instructions}}">{{template "theme/phrase" dict "Key" "pulls.overview.resolve_conflicts" "Fallback" $instructions}}</a>'
    );
    // Only the live merge form has a method menu. The disabled control has no caret.
    const disabled = actions.split("{{else if $showDisabledMerge}}")[1].split("{{end}}")[0];
    expect(disabled).toContain(
      '<button class="ui button" disabled>{{ctx.Locale.Tr "repo.pulls.merge_pull_request"}}</button>'
    );
    expect(disabled.match(/<button /g)).toHaveLength(1);
    expect(css).toMatch(
      /\[data-merge-tone="danger"\].*\.github-pull-overview-header \{\s*& \.ui\.button \{\s*min-height: 28px;/
    );
    expect(read("templates", "repo", "issue", "view_content", "pull_merge_instruction.tmpl")).toContain(
      '<details class="collapsible" id="pull-merge-instructions">'
    );
    for (const next of ["delete_branch", "instructions", "ready", "update"])
      expect(pull.includes(`{{$next = "${next}"}}`), next).toBe(true);
    // Forgejo's merge box rows stay, folded away under the header.
    expect(pull).toContain('<details class="github-pull-overview-details">');
    // Both the short heading and Forgejo's explanation keep the protected paths visible.
    expect(header).toContain(
      '"Key" "pulls.overview.protected_files_title" "Fallback" (ctx.Locale.TrN $.ChangedProtectedFilesNum "repo.pulls.blocked_by_changed_protected_files_1" "repo.pulls.blocked_by_changed_protected_files_n")'
    );
    const reason = pull.slice(
      pull.indexOf('<p class="github-pull-overview-reason">'),
      pull.indexOf("</p>", pull.indexOf('<p class="github-pull-overview-reason">'))
    );
    expect(reason).toContain(
      '{{- if eq $blocker "protected_files"}}{{range $i, $file := .ChangedProtectedFiles}}{{if $i}}, {{end}}<code>{{$file}}</code>{{end}}'
    );
    // A scheduled merge is told once: by Forgejo's merge form where it is shown, else by the reason line.
    expect(pull).toContain(
      "{{- else if .HasPendingPullRequestMerge}}{{if not $showGeneralMergeForm}}{{$hasPendingPullRequestMergeTip}}{{end}}"
    );
    const script = read("public", "assets", "js", "pull-review.js");
    expect(script).toContain('document.querySelector(".github-pull-overview")');
    expect(script).toContain("[data-pull-overview-reveal]");
    // The merge button's variant has one owner: pull-review.js reads the template's tone and Forgejo's label and
    // writes data-merge-button, and the stylesheet paints only that. Forgejo's own colours of the group (grey, red,
    // primary) and the header's icon decide nothing in the overview.
    expect(pull).toContain('data-merge-tone="{{$tone}}"');
    expect(script.match(/actions\.dataset\.mergeButton = /g)).toHaveLength(1);
    expect(css).toContain('& .github-pull-overview-actions[data-merge-button="primary"] .merge-button {');
    expect(css).not.toMatch(/\.ui\.(red|primary|grey)\.buttons|merge-scheduled|:has\(> \.github-pull-overview-icon/);
    // The caret's menu is GitHub's single-choice menu: the method the button runs, which the script marks, carries
    // the check mark.
    expect(script).toContain('item.toggleAttribute("data-merge-style-selected"');
    expect(read("components", "common", "menu", "menu.css")).toContain("> .item[data-merge-style-selected]::before,");
    // Each merge style GitHub describes in that menu has the theme's phrase for its line, by the style's name, and
    // Forgejo has no text to fall back to (#276).
    for (const style of ["merge", "rebase", "rebase-merge", "squash", "fast-forward-only", "manually-merged"])
      expect(pull).toContain(
        `<span data-merge-style="${style}">{{template "theme/phrase" dict "Key" "pulls.merge_style.${style.replaceAll("-", "_")}_description" "Fallback" ""}}</span>`
      );
    expect(script).toContain('querySelector(":scope > #pull-merge-menu-phrases")');
    // The menu works with the keyboard and tells a screen reader what it is: the caret is a button that opens a menu
    // named by the theme's phrase, with Forgejo's name for the setting as the fallback, and the methods are radio
    // items. The keyboard's place is GitHub's focus ring.
    expect(pull).toContain(
      '<span data-merge-menu-label>{{template "theme/phrase" dict "Key" "pulls.merge_style.menu_label" "Fallback" (ctx.Locale.Tr "repo.settings.merge_style_desc")}}</span>'
    );
    for (const attribute of ['"aria-haspopup": "menu"', 'role: "menu"', 'role: "menuitemradio"', '"aria-checked"'])
      expect(script).toContain(attribute);
    for (const key of ["ArrowDown", "ArrowUp", "Home", "End", "Escape", "Tab"]) expect(script).toContain(key);
    expect(read("components", "common", "menu", "menu.css")).toContain("> .item:has(> .action-text:focus-visible),");
    // GitHub's rows have no clock: Forgejo's takes no column, so the line under the name keeps GitHub's width and
    // a row GitHub's height. The clock sits over the room the name's first line leaves for it.
    const menu = read("components", "common", "menu", "menu.css");
    expect(menu).toMatch(/\.auto-merge-small \{\s*\/\*[^*]*\*\/\s*position: absolute;\s*top: 6px;\s*right: 8px;/);
    expect(menu).toMatch(
      /> \.item:has\(> \.auto-merge-small\)\s*> \.action-text::before \{\s*content: "";\s*float: right;/
    );
  });

  it("lists a member only their own teams on an organization's overview, and an owner all of them", () => {
    const home = fs.readFileSync(path.join(ROOT_DIR, "templates", "org", "home.tmpl"), "utf-8");
    expect(home).toMatch(
      /\{\{range \.Teams\}\}\s*\{\{if or \$\.IsOrganizationOwner \(index \$\.DoerIsMember \.ID\)\}\}\s*<div class="item">/
    );
  });

  it("breaks every explore card's lines in the same place, in both installs", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    // Without the templates: a repository's metadata on its own line under the name, a user's facts one per line.
    const theme = fs.readFileSync(path.join(DIST_DIR, "theme-github-dark.css"), "utf-8");
    expect(theme).toContain("&>.flex-item-header{flex-direction:column;align-items:flex-start;gap:8px;");
    expect(theme).toContain(
      "overflow-wrap:anywhere;flex-direction:column;align-items:flex-start;gap:4px;font-size:12px;& svg{width:12px;min-width:12px}"
    );
    // With the templates: explore and the watched repositories draw the profiles' list, metadata after the content.
    const repoList = read("templates", "explore", "repo_list.tmpl");
    expect(repoList).toContain('{{template "components/repository/results/list" dict "Data" . "View" .TabName}}');
    expect(repoList).not.toContain("flex-item");
    const results = read("components", "repository", "results", "results.css");
    expect(results).toMatch(
      /:is\(\.page-content\.explore\.repositories, \.github-subscriptions\) \.profile-repositories \.flex-item-trailing \{\s*gap: 8px 16px;\s*margin-top: 8px;/
    );
    expect(results).not.toContain("margin-top: auto");
  });

  it("draws Sort as the same button on every Explore tab and keeps it highlighted while open (#359)", () => {
    const theme = fs.readFileSync(path.join(DIST_DIR, "theme-github-dark.css"), "utf-8");
    const rule = (selector: string) => {
      const start = theme.indexOf(selector);
      expect(start, selector).toBeGreaterThan(-1);
      return theme.slice(start + selector.length, theme.indexOf("}", start));
    };
    // Repositories has Forgejo's filter menu; Users and Organizations a <details> beside the search field.
    const button = rule(".ui.small.secondary.filter.menu{& .ui.small.dropdown.item{");
    const summary = rule(".list-header>.button-row>details.dropdown{&>summary.options{");
    expect(button).toContain("background-color:var(--color-button)");
    expect(summary.startsWith(button.split("&:hover")[0])).toBe(true);
    expect(theme).toContain("height:32px;min-height:32px;padding:0 12px;font-size:13px;font-weight:500}");
    expect(theme).toContain("&[open]>summary.options{background:var(--github-button-default-bgColor-active)}");
  });

  it("draws Forgejo's grey buttons, such as the merge of a pull request that adds no changes, as default buttons", () => {
    const theme = fs.readFileSync(path.join(DIST_DIR, "theme-github-dark.css"), "utf-8");
    expect(theme).toContain(".ui.grey.button,.ui.grey.buttons .button{background-color:var(--color-button);");
  });

  it("shows the merge rows' icons whole and their files as GitHub's file list, in both installs (#223)", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const pull = read("templates", "repo", "issue", "view_content", "pull.tmpl");
    // One file list for conflicting and changed protected files, inside the row under its title.
    expect(read("templates", "repo", "issue", "view_content", "pull_merge_files.tmpl")).toContain(
      '<ul class="pull-merge-files">\n\t{{range .}}\n\t<li>{{svg "octicon-file"}}<code>{{.}}</code></li>'
    );
    expect(pull).toContain('{{template "repo/issue/view_content/pull_merge_files" .ConflictedFiles}}');
    expect(
      pull.match(/\{\{template "repo\/issue\/view_content\/pull_merge_files" \.ChangedProtectedFiles\}\}/g)
    ).toHaveLength(2);
    expect(pull).not.toMatch(/<ul>|<ul class="pull-merge-files">/);
    // A merge that will be signed is a met requirement: a white lock on green, not Forgejo's green lock on grey.
    expect(pull).toContain('<div class="item pull-merge-status">\n\t\t\t\t\t\t\t\t{{svg "octicon-lock"}}');
    expect(pull).not.toContain('{{svg "octicon-lock" 16 "text green"}}');
    // The round badge is the svg itself; its rounded clip would cut the drawing to a 16px circle.
    // GitHub's ActionList of files, measured on github.com: 33px items 8px in from a list that starts 16px left of
    // the title's text, 6px 8px of padding, the muted 16px file icon at the title's text and the path 8px after it.
    const files = read("styles", "pages", "pull-review.css");
    const list = files.slice(
      files.indexOf("    & .pull-merge-files {"),
      files.indexOf("\n    }\n", files.indexOf("    & .pull-merge-files {"))
    );
    for (const declaration of [
      "margin: 0 0 0 calc(-2 * 8px);",
      "min-height: 33px;",
      "margin: 0 8px;",
      "padding: 6px 8px;",
      "gap: 8px;",
      "color: var(--color-text-light-1);",
      "font-family: var(--fonts-monospace);",
      "font-size: 12px;",
      "line-height: 20px;",
    ])
      expect(list, declaration).toContain(declaration);
    const css = read("styles", "pages", "pull-review.css");
    const badge = css.slice(
      css.indexOf("    & > .item > svg:first-child,\n"),
      css.indexOf("}", css.indexOf("    & > .item > svg:first-child,\n"))
    );
    expect(badge).toContain("border-radius: 50%;");
    expect(badge).toContain("overflow: visible;");
    // Without the templates, Forgejo's own list of protected files gets the same monospace list, and its rows no
    // longer get the separator that Gitea's merge box drew between neighbouring rows.
    const theme = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}dark.css`), "utf-8");
    expect(theme).toContain(
      "&>ul{margin:0;padding-inline-start:calc(16px + .25rem);list-style:none;&>li{font-family:var(--fonts-monospace);overflow-wrap:anywhere;padding:6.5px 0;font-size:12px;line-height:20px}}"
    );
    expect(theme).not.toMatch(/&:has\(\+ ?\.item\)\{border-bottom/);
  });

  it("lists a pull request's checks in the overview's Checks segment, opened by click or keyboard", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    // An open segment's list lies over the conversation, across the whole box.
    const css = read("styles", "pages", "pull-review.css");
    expect(css).toMatch(/& \.github-pull-overview-segments \{\s*position: relative;/);
    // GitHub's segments share one row in equal parts or all stack, below 768px or under 160px each; a grid that wraps
    // by width would leave an empty cell, drawn in the divider colour.
    expect(css).toContain(
      "grid-template-columns: repeat(auto-fit, minmax(clamp(100% / 3 - 1px, (482px - 100%) * 999, 100%), 1fr));"
    );
    expect(css).toMatch(
      /@media \(max-width: 767\.98px\) \{\s*& \.github-pull-overview-segments \{\s*grid-template-columns: minmax\(0, 1fr\);/
    );
    expect(css).not.toContain("minmax(160px, 1fr)");
    expect(css).toMatch(
      /& \.github-pull-overview-panel \{\s*position: absolute;\s*z-index: 10;\s*inset: 100% -1px auto;/
    );
    const folder = path.join(ROOT_DIR, "templates", "repo", "issue", "view_content");
    expect(fs.existsSync(path.join(folder, "pull_merge_checks.tmpl"))).toBe(false);
    const pull = read("templates", "repo", "issue", "view_content", "pull.tmpl");
    const segments = pull.slice(pull.indexOf('<div class="github-pull-overview-segments">'));
    expect(segments).toContain('{{template "repo/issue/view_content/pull_overview_checks" (dict');
    // Checks that branch protection expects but nobody reported count too.
    expect(pull).toContain("{{if or .LatestCommitStatus .MissingRequiredChecks}}");
    const checks = read("templates", "repo", "issue", "view_content", "pull_overview_checks.tmpl");
    // A <details> opens by click, Enter or Space; sharing a name keeps one segment open at a time.
    expect(checks).toContain(
      '<details class="github-pull-overview-segment github-pull-overview-checks" name="pull-overview-segment"'
    );
    expect(checks.indexOf("<summary>")).toBeLessThan(
      checks.indexOf('<div class="github-pull-overview-panel" id="pull-checks" tabindex="-1">')
    );
    expect(checks).toContain('{{template "repo/issue/view_content/pull_merge_check_row" dict "Status" .');
    expect(checks).toContain('{{ctx.Locale.Tr "repo.pulls.status_checks_requested"}}');
    expect(checks).toContain("{{if .CommitStatus}}{{$state = .CommitStatus.State}}{{end}}");
    expect(checks).not.toContain("commit-status-hide-checks");
    const script = read("public", "assets", "js", "pull-review.js");
    expect(script).toContain('document.querySelector(".github-pull-overview-segments")');
    expect(script).toContain('event.key !== "Escape"');
  });

  it("gives absent check states zero width in the pull request overview", () => {
    const css = fs.readFileSync(path.join(ROOT_DIR, "styles", "pages", "pull-review.css"), "utf-8");
    const bar = css.slice(
      css.indexOf("& .github-pull-overview-bar {"),
      css.indexOf("& .github-pull-overview-approvals {")
    );
    // Both endpoints are 100% for successful and skipped checks. A gradient can still paint its last stop in Firefox.
    expect(bar).toContain("background: var(--github-bgColor-success-emphasis);");
    expect(bar).toContain("width: calc(var(--segment-pending) - var(--segment-success));");
    expect(bar).toContain("width: calc(100% - var(--segment-pending));");
  });

  it("counts approvals in the overview's Approvals segment with Forgejo's own numbers", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    // Missing approvals leave the bar neutral. With nothing required, and in Comments without conversations, it is
    // GitHub's unavailable bar: 2px stripes of the page colour at 135deg over the muted neutral fill, in a border.
    const css = read("styles", "pages", "pull-review.css");
    expect(css).toMatch(/& \.github-pull-overview-approvals \{\s*--segment-rest: var\(--color-secondary\);/);
    expect(css).toContain(
      `& .github-pull-overview-segment-unavailable .github-pull-overview-bar {
    border: 1px solid var(--color-light-border);
    background: repeating-linear-gradient(135deg, transparent 0 2px, var(--color-body) 2px 4px)
      var(--github-bgColor-neutral-muted);
  }`
    );
    const comments = read("templates", "repo", "issue", "view_content", "pull_overview_comments.tmpl");
    expect(comments).toContain("{{if not $conversations}} github-pull-overview-segment-unavailable{{end}}");
    // Every palette defines the fill, so no theme falls back to nothing; an auto theme only imports a light and a dark one.
    for (const theme of fs.readdirSync(DIST_DIR).filter(name => /^theme-.+\.css$/.test(name))) {
      const sheet = fs.readFileSync(path.join(DIST_DIR, theme), "utf-8");
      if (!sheet.startsWith("@import")) expect(sheet, theme).toContain("--github-bgColor-neutral-muted:");
    }
    const pull = read("templates", "repo", "issue", "view_content", "pull.tmpl");
    const segments = pull.slice(pull.indexOf('<div class="github-pull-overview-segments">'));
    // Forgejo counts the approvals that count (official, not stale) and decides whether they block the merge.
    for (const part of [
      '{{template "repo/issue/view_content/pull_overview_approvals" (dict',
      '"Required" $requiredApprovals',
      '"Granted" $grantedApprovals',
      '"Blocked" (eq $blocker "approvals")',
      '"Reviewers" .PullReviewers',
    ])
      expect(segments).toContain(part);
    expect(pull.match(/\.GrantedApprovals/g)).toHaveLength(4);
    const approvals = read("templates", "repo", "issue", "view_content", "pull_overview_approvals.tmpl");
    expect(approvals).toContain('name="pull-overview-segment"');
    // Without a rule that requires approvals, GitHub says so over a hatched bar.
    expect(approvals).toContain("{{if not .Required}} github-pull-overview-segment-unavailable{{end}}");
    expect(approvals).toContain('"Key" "pulls.overview.approvals_not_required"');
    expect(approvals).toContain('"Key" "pulls.overview.approvals_count" "Granted" .Granted "Required" .Required');
    // Reviewers show the sidebar's review state icons.
    expect(approvals).toContain(
      '{{svg (printf "octicon-%s" .Review.Type.Icon) 16 (printf "text %s" .Review.HTMLTypeColorName)}}'
    );
    expect(approvals).toContain('{{ctx.Locale.Tr "repo.issues.new.no_reviewers"}}');
  });

  it("jumps from the overview's Comments segment to the first unresolved conversation", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    // The link looks like the other segments' summaries.
    expect(read("styles", "pages", "pull-review.css")).toContain(
      "  & .github-pull-overview-segment > summary,\n  & a.github-pull-overview-segment {"
    );
    const pull = read("templates", "repo", "issue", "view_content", "pull.tmpl");
    const segments = pull.slice(pull.indexOf('<div class="github-pull-overview-segments">'));
    // Checks, Comments and Approvals, in GitHub's order.
    const order = ["pull_overview_checks", "pull_overview_comments", "pull_overview_approvals"].map(name =>
      segments.indexOf(`{{template "repo/issue/view_content/${name}"`)
    );
    expect(order.every(index => index > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    const comments = read("templates", "repo", "issue", "view_content", "pull_overview_comments.tmpl");
    // A conversation is a submitted review's code comment thread, resolved when the timeline shows it resolved.
    expect(comments).toContain("{{range $file, $lines := .Review.CodeComments}}{{range $line, $comms := $lines}}");
    expect(comments).toContain("{{if ne $first.Review.Type 0}}");
    expect(comments).toContain("{{if not $first.IsResolved}}");
    // The first unresolved conversation, else the first comment, else the description.
    expect(comments).toContain("{{if not $target}}{{$target = $first.HashTag}}{{end}}");
    expect(comments).toContain("{{if not $target}}{{$target = $firstComment}}{{end}}");
    expect(comments).toContain("{{if not $target}}{{$target = .IssueAnchor}}{{end}}");
    expect(comments).toContain(
      '<a class="github-pull-overview-segment github-pull-overview-comments{{if not $conversations}} github-pull-overview-segment-unavailable{{end}}" href="#{{$target}}"'
    );
    expect(comments).toContain('"Key" "pulls.overview.unresolved" "Count" $unresolved');
  });

  it("highlights the reader's own list rows only in the templates and only while the admin's switch is on", () => {
    const dist = (...parts: string[]) => fs.readFileSync(path.join(DIST_DIR, "forgejo", ...parts), "utf-8");
    const list = dist("templates", "shared", "issuelist.tmpl");
    // Marked only for a real poster who is the signed-in reader: never an imported row, which keeps its original
    // author's name, and never signed out, when SignedUserID is 0 and no poster's ID is.
    expect(list).toContain("{{$own := and (not .OriginalAuthor) (gt .Poster.ID 0) (eq .Poster.ID $.SignedUserID)}}");
    expect(list).toContain('<span class="issue-meta-event{{if $own}} theme-own{{end}}">');
    // The compact density's meta names the same author.
    expect(list).toContain('<span class="issue-meta-compact-author{{if $own}} theme-own{{end}}">{{$author}}</span>');
    expect(list.match(/theme-own/g)).toHaveLength(2);
    // The highlight colours the poster's name, its own element in the author link, and not the opt-in avatar before it.
    expect(list).toContain('`<a class="author" href="%s">%s<span>%s</span></a>` .Poster.HomeLink');
    const page = dist("public", "assets", "css", "components", "pages", "issue-list.css");
    const rules = page.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
    const switchOn = "calc(100% * var(--custom-own-highlight, 0))";
    // The name with GitHub's wording, or the link in Forgejo's sentence without it. Both mix the theme's highlight
    // colours in by the switch, so at 0 or unset they keep the inherited colour and no background.
    expect(rules).toContain(
      "#issue-list :is(.issue-meta .issue-meta-event, .issue-meta-compact-author).theme-own :is(.author > span, a:not(.author)) { " +
        `color: color-mix(in srgb, var(--color-highlight-fg) ${switchOn}, currentColor); ` +
        `background-color: color-mix( in srgb, var(--color-highlight-bg) ${switchOn}, transparent ); }`
    );
    // No default of its own: loaded after custom/header.tmpl, it would override the admin's :root.
    expect(rules).not.toMatch(/--custom-own-highlight\s*:/);
    // The rule above, matched whole, has no !important; the stylesheet's only one is the avatar's alignment (#217).
    // The size-limited theme files stay as they were: none of this is built into them.
    for (const theme of fs.readdirSync(DIST_DIR).filter(name => /^theme-.+\.css$/.test(name))) {
      const css = fs.readFileSync(path.join(DIST_DIR, theme), "utf-8");
      expect(css, theme).not.toContain("theme-own");
      expect(css, theme).not.toContain("own-highlight");
    }
  });

  it("offers GitHub's compact density for every issue and pull request list, chosen per browser, from 768px", () => {
    const dist = (...parts: string[]) => fs.readFileSync(path.join(DIST_DIR, "forgejo", ...parts), "utf-8");
    // One toggle partial, last in both filter bars after the overflowing filter row.
    for (const [template, list] of [
      ["repo/issue/filters.tmpl", ".themeList"],
      ["user/dashboard/issues.tmpl", "$themeList"],
    ]) {
      const markup = dist("templates", ...template.split("/"));
      const right = markup.slice(markup.indexOf('<div class="issue-list-toolbar-right">'));
      expect(
        right.indexOf('{{template "components/common/density/density" dict "List" ' + list + "}}")
      ).toBeGreaterThan(right.indexOf('{{template "components/common/overflow/overflow" dict}}'));
    }
    expect(dist("templates", "base", "component_assets.tmpl")).toContain("/css/components/common/density/density.css");
    const toggle = dist("public", "assets", "css", "components", "common", "density", "density.css");
    expect(toggle).toContain("border: 1px solid var(--github-controlTrack-borderColor-rest);");
    expect(toggle).toContain("border: 1px solid var(--github-controlKnob-borderColor-rest);");
    expect(toggle).toMatch(/@media \(max-width: 767\.98px\) \{\s*\.theme-density \{\s*display: none;/);
    // Every compact rule sits in one block from 768px, on top of the theme files' row rules, so phones keep the
    // comfortable rows; none needs !important.
    const page = dist("public", "assets", "css", "components", "pages", "issue-list.css");
    const block = page.slice(page.indexOf("@media (min-width: 768px) {"));
    expect(page.indexOf("data-theme-list-density")).toBeGreaterThan(page.indexOf("@media (min-width: 768px) {"));
    expect(page.match(/data-theme-list-density/g)).toHaveLength(1);
    expect(block).toContain(
      ':root[data-theme-list-density="compact"] .page-content.issue-list:is(.github-issues, .github-pull-list) #issue-list {'
    );
    expect(block).toContain("grid-template-columns: auto minmax(0, 1fr) repeat(4, 72px);");
    expect(block).toContain("min-height: 37px;");
    expect(block).toContain('content: "—";');
    // GitHub's compact rows show no avatar: the opt-in one of #217 stays hidden in them whatever the switch holds.
    expect(block.replace(/\s+/g, " ")).toContain(
      "& .issue-meta-compact .author > img.theme-list-avatar { display: none; }"
    );
    expect(block).not.toContain("!important");
    // Every cell's element is rendered, empty without a value, so a compact row always has its four cells.
    const list = dist("templates", "shared", "issuelist.tmpl");
    expect(list).toMatch(/<span class="issue-meta-checks">\s*\{\{- if \(index \$\.CommitStatuses/);
    expect(list).toMatch(/<div class="text grey issue-trailing-comments">\s*\{\{- if \.NumComments -\}\}/);
    expect(list).toMatch(/<div class="text grey issue-trailing-assignees">\s*\{\{- range \.Assignees -\}\}/);
    expect(list).toContain(
      '<div class="text grey flex-text-block issue-trailing-time{{if .IsPull}} theme-comfortable-only{{end}}">'
    );
    expect(list).not.toContain("{{if or .TotalTrackedTime .Assignees .NumComments}}");
    // The compact meta names only: the reference and the author, the same with and without the wording add-on.
    const meta = list.slice(
      list.indexOf('<span class="issue-meta-compact">'),
      list.indexOf('<div class="flex-item-body')
    );
    expect(meta).toContain('<a class="issue-meta-compact-ref" href="{{$link}}">#{{.Index}}</a>');
    expect(meta).toContain('<a class="issue-meta-compact-ref" href="{{.Repo.Link}}">{{.Repo.FullName}}</a>');
    expect(meta).not.toContain("theme/phrase");
    // The toggle's track and knob borders are theme colours, defined by every palette; the theme files hold nothing
    // of the toggle or the compact rows, which need the templates.
    for (const theme of fs.readdirSync(DIST_DIR).filter(name => /^theme-.+\.css$/.test(name))) {
      const css = fs.readFileSync(path.join(DIST_DIR, theme), "utf-8");
      if (css.startsWith("@import")) continue;
      expect(css, theme).toContain("--github-controlTrack-borderColor-rest:");
      expect(css, theme).toContain("--github-controlKnob-borderColor-rest:");
      expect(css, theme).not.toContain("theme-density");
      expect(css, theme).not.toContain("list-density");
    }
  });

  it("draws GitHub's keyboard focus ring on buttons with one !important, against Forgejo's in-page shadow reset", () => {
    const source = fs.readFileSync(path.join(ROOT_DIR, "styles", "public", "button.ts"), "utf-8");
    const declarations = source.replace(/\/\*[\s\S]*?\*\//g, "").match(/[^;{}]*!important[^;{}]*/g) ?? [];
    // Forgejo's .page-content .ui.button { box-shadow: none !important } can only be beaten by !important, so in-page
    // primary buttons get their resting shadow and focus inner ring through this one declaration and nothing else.
    expect(declarations.map(declaration => declaration.trim())).toEqual([
      "box-shadow: var(--theme-primary-button-shadow, none) !important",
    ]);
    const css = fs.readFileSync(path.join(DIST_DIR, "theme-github-light.css"), "utf-8");
    expect(css).toContain(
      ":is(.button,.theme-control):focus-visible{outline:2px solid var(--github-borderColor-accent-emphasis);outline-offset:-2px;box-shadow:none}"
    );
    expect(css).toContain(
      ".page-content :is(.ui.primary.button:not(.basic),.ui.primary.buttons .button){box-shadow:var(--theme-primary-button-shadow,none)!important}"
    );
  });

  it("gives every button GitHub's disabled colours at full opacity, and its pressed colours", () => {
    const css = fs.readFileSync(path.join(DIST_DIR, "theme-github-light.css"), "utf-8");
    // Forgejo fades disabled buttons with opacity: var(--opacity-disabled) !important; the variable undoes it.
    for (const kind of ["default", "primary", "danger"])
      expect(css, kind).toContain(`var(--github-button-${kind}-fgColor-disabled)`);
    expect(css).toContain(".button:is(:disabled,.disabled),.ui.buttons .button.disabled,");
    expect(css).toContain("{--opacity-disabled:1;cursor:not-allowed;");
    expect(css).toContain("var(--github-button-danger-shadow-selected)");
    expect(css).toContain(".button.secondary:not(.ui){&:hover{background:var(--color-hover)}&:active{");
    const control = fs.readFileSync(path.join(ROOT_DIR, "components", "common", "button", "button.css"), "utf-8");
    expect(control).toContain(
      ".theme-control:active,\n.button.theme-control:active {\n  background: var(--github-button-default-bgColor-active);"
    );
    expect(control).toContain(".button.theme-control:is(:disabled, .disabled) {\n  --opacity-disabled: 1;");
  });

  it("edits a title from GitHub's pen after its number and gives a pull request's title row the green Code menu", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const title = read("templates", "repo", "issue", "view_title.tmpl");
    // Forgejo's title editor binds the button by id inside #issue-title-display; issues and pull requests share it.
    expect(title.match(/id="issue-title-edit-show"/g)).toHaveLength(1);
    const heading = title.slice(title.indexOf('<h1 class="tw-break-anywhere">'), title.indexOf("</h1>"));
    expect(heading).toContain(
      '<button id="issue-title-edit-show" type="button" class="theme-icon-button" data-tooltip-placement="bottom"'
    );
    expect(heading).toContain('{{svg "octicon-pencil" 16}}');
    expect(heading).toContain('"Fallback" (ctx.Locale.Tr "repo.issues.edit")');
    // The editor keeps Forgejo's quick-submit handler and the shared control sizes on every tab.
    const editor = title.slice(
      title.indexOf('id="issue-title-editor"'),
      title.indexOf('<div class="issue-title-meta">')
    );
    expect(editor).toContain('class="js-quick-submit"');
    expect(editor).toContain('class="ui basic cancel button theme-control"');
    expect(editor).toContain('class="ui primary button theme-control"');
    expect(editor).toContain('<kbd aria-hidden="true">');
    expect(editor).toContain('/js/issue-title.js" defer');
    expect(read("styles", "pages", "issue-conversation.css")).toMatch(
      /#issue-title-editor\s*\{[^]*?font: 400 14px\/20px var\(--fonts-proportional\)/
    );
    // The header's copy button is the one owner of Forgejo's reference; the sidebar no longer shows it.
    const actions = title.slice(
      title.indexOf('<div class="button-row">'),
      title.indexOf("{{if $canEditIssueTitle}}\n\t<div")
    );
    expect(actions).toContain(
      '<button type="button" class="theme-icon-button" data-clipboard-text="{{$issueReference}}" data-tooltip-placement="bottom"'
    );
    expect(actions).toContain('printf "%s#%d" .Issue.Repo.FullName .Issue.Index');
    expect(actions).toContain('printf "%s!%d" .Issue.Repo.FullName .Issue.Index');
    expect(read("templates", "repo", "issue", "view_content", "sidebar.tmpl")).not.toContain("sidebar/reference");
    expect(title).toContain('"Primary" true "Class" "pull-code-menu" "Items" "repo/issue/view_title_code"');
    expect(title).toContain(
      "(not .Issue.PullRequest.HasMerged) (not .Issue.IsClosed) (.Permission.CanRead $.UnitTypeCode)"
    );
    const menu = read("templates", "repo", "issue", "view_title_code.tmpl");
    for (const part of [
      '{{template "repo/clone_buttons" .}}',
      '{{template "repo/clone_script" .}}',
      'ctx.Locale.Tr "repo.pulls.cmd_instruction_checkout_title"',
      'data-clipboard-target="#pull-checkout-command"',
      "+refs/pull/{{$pull.Index}}/head:{{$localBranch}}",
      'git switch "{{$localBranch}}"',
    ])
      expect(menu).toContain(part);
    const dropdown = read("components", "common", "dropdown", "dropdown.tmpl");
    expect(dropdown).toContain("{{with .Class}} {{.}}{{end}}");
    expect(dropdown).toContain("{{if .Primary}} primary{{end}}");
  });

  it("styles every issue sidebar picker once, as GitHub's SelectPanel, with its choices in a list of their own", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    // One owner in the theme stylesheets, so installs without the templates get the pickers too.
    const picker = read("styles", "components", "issues", "select_panel.ts");
    for (const name of [
      ".select-reviewers-modify",
      ".select-assignees",
      ".select-assignees-modify",
      ".select-label",
      ".select-project",
      ".select-milestone",
      ".theme-issue-development",
    ])
      expect(picker).toContain(name);
    expect(picker).toMatch(/\$\{panel\} \{\s*left: auto;\s*right: 0;\s*width: 320px;/);
    expect(picker).toMatch(/\$\{picker\} > \.text \{[^}]*height: 28px;[^}]*padding: 0 12px 0 8px;/);
    expect(picker).toContain("${checkboxStyle};");
    expect(picker).toContain("&.checked::before {\n        ${checkboxCheckedStyle};");
    const theme = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}dark.css`), "utf-8");
    expect(theme).toContain("select-reviewers-modify");
    expect(theme).toContain("width:320px");
    // The checkbox look has one owner, shared with native checkboxes.
    expect(read("styles", "public", "input.ts")).toContain("${checkboxStyle};");
    // No page restyles the pickers' triggers or rows.
    expect(fs.existsSync(path.join(ROOT_DIR, "styles", "public", "dropdown", "label_dropdown.ts"))).toBe(false);
    expect(read("styles", "pages", "issue-conversation.css")).not.toContain(".ui.dropdown > :is(a, span).text");
    expect(read("styles", "pages", "issue-new.css")).not.toContain(".ui.dropdown > :is(a, span).text");
    expect(read("styles", "components", "issues", "issue_sidebar.ts")).not.toContain(
      "> .ui.dropdown > :is(a, span).text.muted"
    );
    // The choices scroll in a list of their own; the new issue form's lists repeat the data-id Forgejo's script reads
    // from a choice's parent.
    const templates = (...parts: string[]) => read("templates", "repo", "issue", ...parts);
    expect(templates("view_content", "sidebar", "assignees.tmpl")).toContain(
      '<div class="scrolling menu"{{if not .isExistingIssue}} data-id="#assignee_ids"{{end}}>'
    );
    expect(templates("labels", "labels_selector_field.tmpl")).toContain(
      '<div class="scrolling menu"{{if not .Issue}} data-id="#label_ids"{{end}}>'
    );
    expect(templates("labels", "labels_selector_field.tmpl")).toContain(
      '<div class="no-select item">{{ctx.Locale.Tr "repo.issues.new.clear_labels"}}</div>'
    );
    for (const file of [
      ["view_content", "sidebar", "projects.tmpl"],
      ["view_content", "sidebar", "pull_review.tmpl"],
      ["milestone", "select_menu.tmpl"],
      ["new_form.tmpl"],
    ])
      expect(templates(...file), file.join("/")).toContain('<div class="scrolling menu">');
    // A team sits in a person's column, and the Development picker is as wide as the others.
    expect(templates("view_content", "sidebar", "pull_review.tmpl")).not.toContain("tw-ml-4");
    expect(templates("view_content", "sidebar", "branch_selector_field.tmpl")).not.toContain("tw-max-w-full");
  });

  it("draws the issue list's filter and bulk action menus as GitHub's SelectPanel, with the sidebar pickers' owner", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const panel = read("styles", "components", "issues", "select_panel.ts");
    expect(panel).toContain(
      'const filter = ":is(.issue-list-toolbar-right, .actions-main) .filter.menu .ui.dropdown.item > .menu";'
    );
    // The Actions run list's filters are the same panel and trigger; no second copy of either.
    const actionsList = read("public", "actions-list.css");
    expect(actionsList).not.toMatch(/& > \.header|& > \.search\.input|& > \.item\.active/);
    expect(actionsList).not.toContain("actions-filter-check");
    const runs = read("templates", "repo", "actions", "list_inner.tmpl");
    expect(runs.match(/<div class="theme-select-panel-title">/g)).toHaveLength(3);
    expect(runs).not.toMatch(/ active\{\{end\}\}"/);
    // As GitHub's panels, no "All ..." row: the chosen choice's link clears its filter.
    for (const key of [
      'actions.runs.all_workflows"}}</a>',
      "actions.runs.actors_no_select",
      "actions.runs.status_no_select",
    ])
      expect(runs).not.toContain(key);
    expect(panel).toContain("const panel = `:is(${picker} > .menu, ${filter})`;");
    // A hovered or highlighted choice hides the lines beside it. LightningCSS drops the border-image shorthand's
    // "none", so the built theme must keep the longhand.
    const theme = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}dark.css`), "utf-8");
    expect(theme).toContain(
      "item:is(:hover,.selected)+:is(.item,.divider.dynamic-item+.item){border-image-source:none}"
    );
    expect(fs.existsSync(path.join(ROOT_DIR, "styles", "components", "issues", "issue_picker.ts"))).toBe(false);
    // A choice may have a second line: no shared rule pins menu items to 32px, nor makes a secondary menu's dropdown
    // choices its own 32px items.
    expect(read("styles", "public", "dropdown", "dropdown.ts")).not.toMatch(/[^-]height: 32px !important/);
    expect(read("styles", "public", "menu", "secondary_menu.ts")).toContain(
      ".item:where(:not(.ui.dropdown > .menu .item))"
    );
    // Every filter menu opens with GitHub's title, a theme phrase with Forgejo's word as the fallback.
    const filters = read("templates", "repo", "issue", "filter_list.tmpl");
    const labels = read("templates", "shared", "label_filter.tmpl");
    const dashboard = read("templates", "user", "dashboard", "issues.tmpl");
    for (const key of ["by_author", "by_milestone", "by_project", "by_assignees", "by_type", "sort_by"])
      expect(filters).toContain(
        `<div class="theme-select-panel-title">{{template "theme/phrase" dict "Key" "issues.filter.${key}"`
      );
    expect(labels).toContain('"Key" "issues.filter.by_label"');
    for (const key of ["by_project", "sort_by"]) expect(dashboard).toContain(`"Key" "issues.filter.${key}"`);
    // The templates mark a chosen choice for GitHub's check, not with Fomantic's bold .active.
    for (const template of [filters.slice(filters.indexOf("<!-- Milestone -->")), labels])
      expect(template).not.toMatch(/active selected|\}\}active \{\{end\}\}item/);
    expect(filters).toContain('{{svg "octicon-check" 16 "theme-select-panel-check"}}');
    // A label is a checkbox and GitHub's colour dot, name and description, in the filter and the bulk action alike.
    const actions = read("templates", "repo", "issue", "filter_actions.tmpl");
    for (const template of [labels, actions]) {
      expect(template).toContain('{{template "components/repository/label/dot" .}}');
      expect(template).toContain('<span class="theme-select-panel-checkbox{{if');
    }
    // GitHub's label panel: the chosen labels under "Selected", then "No labels" and the others, and no "All
    // labels"; the single-choice panels have no "All ..." row either, the chosen choice's link clearing the filter.
    expect(labels).toContain('"Key" "issues.filter.selected"');
    expect(labels).not.toContain("repo.issues.filter_label_no_select");
    for (const key of ["filter_milestone_all", "filter_project_all", "filter_assginee_no_select"])
      expect(filters).not.toContain(`repo.issues.${key}`);
    expect(filters).toContain("&milestone={{if eq $.MilestoneID .ID}}0{{else}}{{.ID}}{{end}}&");
    // A filter moved into the "⋯" menu opens its panel on its own, as GitHub's: the overflow lists it with its icon
    // and "…", and never lays its menu out inside the list.
    const overflow = read("components", "common", "overflow", "overflow.css");
    expect(overflow).not.toContain("position: static");
    expect(overflow).toContain('content: "…";');
    for (const icon of ["octicon-person", "octicon-milestone", "octicon-table", "octicon-mention", "octicon-sort-desc"])
      expect(filters).toContain(`{{svg "${icon}" 16 "theme-overflow-icon"}}`);
    expect(labels).toContain('{{svg "octicon-tag" 16 "theme-overflow-icon"}}');
  });

  it("puts the author's avatar beside the new issue heading and form, as GitHub's Create new issue does", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const page = read("templates", "repo", "issue", "new.tmpl");
    expect(page).toContain("{{ctx.AvatarUtils.Avatar .SignedUser 32}}");
    expect(page.indexOf('<div class="issue-new-main">')).toBeLessThan(page.indexOf('<h1 class="issue-new-heading">'));
    expect(page.indexOf('<h1 class="issue-new-heading">')).toBeLessThan(
      page.indexOf('{{template "repo/issue/new_form" .}}')
    );
    const css = read("styles", "pages", "issue-new.css");
    // 32px avatar, 12px to the heading and form; gone below GitHub's medium breakpoint and in a project's side panel.
    expect(css).toMatch(/\.issue-new-author \{[^}]*gap: 12px;/);
    expect(css).toMatch(/\.issue-new-avatar > img\.ui\.avatar \{[^}]*width: 32px;[^}]*height: 32px;/);
    expect(css).toMatch(/@media \(max-width: 767\.98px\) \{[^@]*& \.issue-new-avatar \{\s*display: none;/);
    expect(css).toMatch(/\.github-embedded \.page-content\.github-issue-new \.issue-new-avatar \{\s*display: none;/);
  });

  it("puts the attach line inside the editor's box, in GitHub's words with the add-on", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    // The description and comment editors take their attach line inside the box instead of a field below it.
    const tab = read("templates", "repo", "issue", "comment_tab.tmpl");
    expect(tab).toContain('"Upload" $upload');
    expect(tab).not.toContain('{{template "repo/upload" .}}');
    const editor = read("templates", "shared", "combomarkdowneditor.tmpl");
    const writer = editor.slice(
      editor.indexOf('data-tab-panel="markdown-writer"'),
      editor.indexOf('data-tab-panel="markdown-previewer"')
    );
    expect(writer).toContain('{{if .Upload}}{{template "repo/upload" dict "Root" .Upload "Editor" true}}{{end}}');
    // One owner of the drop area's markup; only the editor's line takes GitHub's wording.
    const upload = read("templates", "repo", "upload.tmpl");
    expect(upload).toContain("{{if .Editor}}{{$root = .Root}}{{$editor = true}}{{end}}");
    expect(upload).toContain(
      '{{if $editor}}{{template "theme/phrase" dict "Key" "editor.attach_files" "Fallback" (ctx.Locale.Tr "dropzone.default_message")}}'
    );
    // GitHub's 36px row with the paperclip 15px in, the text area's bottom margin given up to it.
    const css = read("components", "common", "editor", "editor.css");
    expect(css).toMatch(
      /& \[data-tab-panel="markdown-writer"\]:has\(> \.ui\.dropzone\) textarea \{\s*margin-bottom: 0;/
    );
    expect(css).toMatch(/& \[data-tab-panel="markdown-writer"\] > \.ui\.dropzone \{\s*padding: 2px 7px;/);
    const en = JSON.parse(read("locales", "en-US.json"));
    expect(en["editor.attach_files"]).toBe("Paste, drop, or click to add files");
    expect(en["issues.new.heading"]).toBe("Create new issue");
    expect(en["issues.new.description_placeholder"]).toBe("Type your description here…");
    expect(en["issues.sidebar.assign_yourself"]).toBe("Assign yourself");
  });

  it("spaces the new issue form and its sidebar as GitHub's measured page", () => {
    const css = fs.readFileSync(path.join(ROOT_DIR, "styles", "pages", "issue-new.css"), "utf-8");
    // 8px from the heading to the first label, 4px from a label to its field, a 438px description box.
    expect(css).toMatch(/& \.issue-new-heading \{\s*margin: 0 0 8px;/);
    expect(css).toMatch(/& > \.issue-content-left > \.field > h3 \{\s*display: block;\s*margin: 0 0 4px;/);
    expect(css).toContain("--theme-editor-min-height: 438px;");
    // 280px of section content beside the form, whose triggers make it GitHub's 296px sidebar 24px from the form.
    expect(css).toContain("grid-template-columns: minmax(0, 1fr) 280px;");
    expect(css).toMatch(
      /:is\(\.page-content\.repository\.new\.issue, \.page-content\.repository\.diff\.compare\.pull\)\s+\.ui\.form\.theme-issue-form\.issue-content \{\s*column-gap: 32px;/
    );
    // 15px from a value to the divider, 8px from it to the next trigger, which rises 4px.
    expect(css).toMatch(/& > \.divider \{\s*width: 100%;\s*margin: 15px 0 12px;/);
  });

  it("shares GitHub's create form between new issues and pull requests, with the chooser and compare page", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const form = read("templates", "repo", "issue", "new_form.tmpl");
    expect(form).toContain('class="issue-content ui comment form form-fetch-action theme-issue-form" id="new-issue"');
    expect(form).toContain(
      '<label for="issue_title">{{template "theme/phrase" dict "Key" "issues.new.title_label" "Fallback" (ctx.Locale.Tr "repo.milestones.title")}}'
    );
    expect(form).toContain(
      '{{template "theme/phrase" dict "Key" "issues.new.description_label" "Fallback" (ctx.Locale.Tr "form.Description")}}'
    );
    expect(form).toContain('href="{{.RepoLink}}/issues">{{ctx.Locale.Tr "cancel"}}</a>');
    expect(form).not.toContain("AvatarUtils.Avatar");
    // The editor, the attach line and the 32px buttons follow the form on both pages, not one page class.
    expect(read("components", "common", "editor", "editor.css")).toContain(".ui.form.theme-issue-form");
    expect(read("components", "common", "button", "button.css")).toContain(
      ".theme-issue-form-actions > .ui.ui.ui.button"
    );
    // The form's rules ship with the templates (issue-new.css), not in the theme stylesheets.
    expect(fs.existsSync(path.join(ROOT_DIR, "styles", "components", "issues", "issue_new.ts"))).toBe(false);
    // A template's fields share the title's 32px input and GitHub's muted caption.
    const issueNew = read("styles", "pages", "issue-new.css");
    expect(issueNew).toContain('& > .issue-content-left > .field > input:is([type="text"], [type="number"])');
    expect(issueNew).toContain("& > .issue-content-left > .field > .help {");

    const choose = read("templates", "repo", "issue", "choose.tmpl");
    expect(choose).toContain('<ul class="theme-box-list theme-box-list-rows theme-issue-choose-list">');
    expect(choose).toContain('{{ctx.Locale.Tr "repo.issues.choose.get_started"}}');
    expect(choose).toContain('{{ctx.Locale.Tr "repo.issues.choose.open_external_link"}}');

    const compare = read("templates", "repo", "diff", "compare.tmpl");
    expect(compare).toContain('<div class="theme-compare-header">');
    expect(compare).toContain('"repo.pulls.title_desc" .CommitCount $headRef $baseRef');
    expect(compare).toContain('<div class="theme-compare-existing">');
    expect(compare).toContain('<div class="theme-empty theme-compare-empty">');
    // Forgejo's script reveals the form from the create box's button and hides the box, its parent.
    expect(compare).toContain('<button class="ui button primary show-form">');
    // Every string comes from Forgejo's locale.
    for (const text of ["Discuss and review", "contributor", "files changed", "Learn about"])
      expect(compare).not.toContain(text);
    const box = read("templates", "repo", "diff", "box.tmpl");
    expect(box).toContain('{{ctx.Locale.Tr "repo.diff.show_split_view"}}');
    expect(box).not.toContain("Showing {{");
    // "Split view" and "Unified view" stay on one line on phones; the row wraps instead.
    const pullRequest = read("styles", "pages", "pull-request.css");
    expect(pullRequest).toMatch(/\.diff-compare-style \{[^}]*white-space: nowrap;/);
    expect(pullRequest).not.toContain(".page-content.github-compare > .ui.container:first-of-type");
  });

  it("draws the comment editor's Write and Preview tabs as GitHub's rounded tabs on the box border", () => {
    const editor = fs.readFileSync(
      path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "common", "editor", "editor.css"),
      "utf-8"
    );
    const block = (selector: string) => {
      const start = editor.indexOf(`${selector} {`);
      expect(start, selector).toBeGreaterThan(-1);
      return editor.slice(start, editor.indexOf("}", start));
    };
    // The header is GitHub's 38px box header: its bottom border, the tabs 1px out over the box's
    // border, and no scrolling of its own, so nothing clips the tabs.
    const toolbarRule = block("  & markdown-toolbar");
    const header = toolbarRule.slice(0, toolbarRule.indexOf("    & "));
    for (const declaration of ["min-height: 38px;", "border-bottom: 1px solid var(--color-light-border);"])
      expect(header).toContain(declaration);
    expect(header).not.toMatch(/overflow(-[xy])?:/);
    expect(block("    & .switch")).toContain("margin: -1px 0 -1px -1px;");
    // Every tab is GitHub's 39px tab with rounded top corners and no bottom edge, whichever one is selected.
    const tab = block("    & .switch .item");
    for (const declaration of [
      "min-height: 39px;",
      "padding: 9px 16px;",
      "border: 1px solid transparent;",
      "border-bottom: 0;",
      "border-radius: var(--border-radius) var(--border-radius) 0 0;",
      "line-height: 20px;",
    ])
      expect(tab).toContain(declaration);
    expect(block("    & .switch .item.active")).toContain("border-color: var(--color-light-border);");
    expect(block("    & .switch .item:focus-visible")).toContain("outline-offset: -6px;");
    expect(editor).not.toContain(".switch .item.active:first-child");
    // The button groups share one wrapper beside the tabs, which Forgejo's toolbar does not have, and it ends with
    // GitHub's "⋯" menu, which takes the buttons that do not fit (components/common/overflow).
    const template = fs.readFileSync(
      path.join(DIST_DIR, "forgejo", "templates", "shared", "combomarkdowneditor.tmpl"),
      "utf-8"
    );
    const actions = template.indexOf(
      '<div class="theme-markdown-toolbar-actions" data-theme-overflow=".markdown-toolbar-button">'
    );
    expect(actions).toBeGreaterThan(template.indexOf('<div class="switch">'));
    expect(actions).toBeLessThan(template.indexOf('<div class="markdown-toolbar-group">'));
    const toolbar = template.slice(actions, template.indexOf("</markdown-toolbar>"));
    expect(toolbar.match(/<div class="markdown-toolbar-group">/g)).toHaveLength(5);
    expect(toolbar.trimEnd()).toMatch(
      /<\/div>\s*\{\{template "components\/common\/overflow\/overflow" dict "Toolbar" true\}\}\s*<\/div>$/
    );
    // Every button closes the menu when clicked in it, and keeps Forgejo's class for its script.
    expect(toolbar.match(/class="markdown-toolbar-button /g)).toHaveLength(16);
    expect(toolbar.match(/class="markdown-toolbar-button theme-dropdown-action/g)).toHaveLength(16);
    // The "⋯" button is one of the toolbar's buttons for the arrow keys, and a closed menu's buttons have no box, so
    // the arrow keys skip them.
    const dropdown = (...parts: string[]) => fs.readFileSync(path.join(DIST_DIR, "forgejo", ...parts), "utf-8");
    expect(dropdown("templates", "components", "common", "dropdown", "dropdown.tmpl")).toContain(
      "{{if .ToolbarItem}} data-md-button{{end}}"
    );
    expect(dropdown("public", "assets", "css", "components", "common", "dropdown", "dropdown.css")).toMatch(
      /\.theme-dropdown:not\(\[open\]\) > \.theme-dropdown-panel \{\s*display: none;/
    );
    // The row never scrolls, which would clip the menu, and the review dialog no longer squeezes the buttons.
    const row = block("    & .theme-markdown-toolbar-actions");
    for (const declaration of ["flex: 1 1 0;", "min-width: 0;"]) expect(row).toContain(declaration);
    for (const workaround of [
      "overflow-x: auto",
      "scrollbar-width",
      "position: sticky",
      "scroll-snap",
      "scroll-padding",
      "inset 1px",
    ])
      expect(editor).not.toContain(workaround);
    const review = fs.readFileSync(
      path.join(ROOT_DIR, "styles", "components", "issues", "pull_files_review.ts"),
      "utf-8"
    );
    expect(review).not.toContain("markdown-toolbar");
    // GitHub's 32px invisible buttons, split into groups by its 17px divider, with the ring inside them.
    const buttonRules = editor.slice(editor.indexOf("  & .markdown-toolbar-button {"));
    for (const declaration of ["width: 32px;", "height: 32px;", "padding: 8px;"])
      expect(buttonRules.slice(0, buttonRules.indexOf("&:hover"))).toContain(declaration);
    expect(buttonRules).toMatch(/&:active \{\s*background: var\(--github-control-transparent-bgColor-active\);/);
    expect(buttonRules.slice(buttonRules.indexOf("&:focus-visible"))).toMatch(
      /^&:focus-visible \{\s*outline: 2px solid var\(--github-fgColor-accent\);\s*outline-offset: -2px;/
    );
    expect(block("    & .markdown-toolbar-group ~ .markdown-toolbar-group::before")).toContain("margin: 0 8px;");
    // The "⋯" menu's shell is the overflow component's, for the editor as for the issue filters: at least GitHub's
    // 192px, wider for Forgejo's longer button names.
    expect(editor).not.toContain(".theme-overflow > .theme-dropdown-panel");
    const overflowMenu = fs.readFileSync(
      path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "common", "overflow", "overflow.css"),
      "utf-8"
    );
    expect(overflowMenu).toMatch(
      /\.theme-overflow\[data-theme-dropdown\] > \.theme-dropdown-panel \{\s*width: max-content;\s*min-width: 192px;/
    );
    // The rows sit in the menu's own 8px padding, 176px wide as GitHub's, with no second padding around them.
    expect(overflowMenu).toMatch(/\.theme-overflow-items \{\s*display: flex;\s*flex-direction: column;\s*\}/);
    // The textarea shows GitHub's focus ring in place of its border.
    expect(block("    &:focus")).toContain("outline: 2px solid var(--github-borderColor-accent-emphasis);");
    // The editor has one owner: forms that want a taller editor set its height there instead of overriding it.
    expect(editor).toContain("min-height: var(--theme-editor-min-height, 123px);");
    expect(editor).toContain("--theme-editor-min-height: 200px;");
    expect(editor.slice(0, editor.indexOf(".ui.dropzone"))).not.toContain("!important");
    for (const page of [
      path.join(ROOT_DIR, "styles", "pages", "issue-new.css"),
      path.join(ROOT_DIR, "styles", "pages", "releases.css"),
    ])
      expect(fs.readFileSync(page, "utf-8"), page).not.toContain(".combo-markdown-editor textarea");
  });

  it("finishes a review in GitHub's dialog: the review type as radios, one Submit review, the attach line inside", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const review = read("templates", "repo", "diff", "new_review.tmpl");
    // Forgejo's form, action and fields; the type is a radio of the same name and values Forgejo's buttons sent.
    expect(review).toContain(
      '<form class="ui form form-fetch-action theme-review-form" action="{{.Link}}/reviews/submit" method="post">'
    );
    expect(review).toContain('<input type="hidden" name="commit_id" value="{{.AfterCommitID}}">');
    expect(review).toContain('data-pending-comment-number="{{.PendingCodeCommentNumber}}"');
    for (const type of ["comment", "approve", "reject"]) expect(review).toContain(`"Name" "type" "Value" "${type}"`);
    expect(review).not.toMatch(/<button[^>]*name="type"/);
    // The author cannot approve or request changes on their own pull request, and Forgejo's reason is the caption.
    const self = review.slice(
      review.indexOf("{{if $self}}"),
      review.indexOf("{{else}}", review.indexOf("{{if $self}}"))
    );
    expect(self.match(/"Disabled" true/g)).toHaveLength(2);
    expect(self).toContain('"Note" (ctx.Locale.Tr "repo.diff.review.self_approve")');
    expect(self).toContain('"Note" (ctx.Locale.Tr "repo.diff.review.self_reject")');
    // One submit button; Forgejo's script closes the panel from each .close, Cancel and the X.
    expect(review.match(/type="submit"/g)).toHaveLength(1);
    expect(review.match(/class="[^"]*\bclose\b[^"]*"/g)).toHaveLength(2);
    // The attach line is the editor's, as in the comment boxes, not a field of its own.
    expect(review).toContain('"Upload" $upload');
    expect(review).not.toContain('{{template "repo/upload"');
    // The choices are the shared radio choice, whose icon is optional and whose note can be a theme phrase.
    const choice = read("components", "common", "form", "choice.tmpl");
    expect(choice).toContain('{{if .Icon}}{{svg .Icon 24 "theme-form-choice-icon"}}{{end}}');
    expect(choice).toContain('{{template "theme/phrase" dict "Key" .NoteKey "Fallback" .Note}}');
    // Primer's disabled radio and disabled title, from the theme's tokens, not a dimmed choice.
    const form = read("components", "common", "form", "form.css");
    const choiceRules = form.slice(form.indexOf(".theme-form-choice {"), form.indexOf(".theme-form-choice-text {"));
    expect(choiceRules).toContain("background: var(--github-control-bgColor-disabled);");
    expect(choiceRules).toContain("color: var(--github-fgColor-disabled);");
    expect(choiceRules).not.toContain("opacity");
    for (const theme of [
      "theme-github-dark.css",
      "theme-github-light.css",
      "theme-github-gitea-dark.css",
      "theme-github-catppuccin-mocha.css",
    ]) {
      const css = fs.readFileSync(path.join(DIST_DIR, theme), "utf-8");
      for (const token of [
        "--github-fgColor-disabled:",
        "--github-control-bgColor-disabled:",
        "--github-control-borderColor-disabled:",
      ])
        expect(css, `${theme} ${token}`).toContain(token);
    }
    // Forgejo's own form, on installs without the templates: each button, and each wrapper Forgejo puts around a
    // disabled one for its tooltip, is one item of the button row, and the row's last item ends 16px from the edge.
    const theme = read("styles", "components", "issues", "pull_files_review.ts");
    expect(theme).toContain("& form:has(> .divider) {");
    expect(theme).toMatch(
      /& > :is\(\.ui\.ui\.ui\.button, span:has\(> \.ui\.button\)\) \{\s*margin: 16px 0;\s*&:last-child \{\s*margin-right: 16px;/
    );
    expect(theme).not.toContain(":last-of-type");
    expect(read("components", "common", "button", "button.css")).not.toContain(".review-box-panel");
  });

  it("joins the file editor's tabs and find button to the editor as GitHub's box header", () => {
    const style = fs.readFileSync(path.join(ROOT_DIR, "styles", "components", "repo", "repo_file_view.ts"), "utf-8");
    expect(style).toContain("#editor-bar ~ .ui.bottom.tab.segment {");
    expect(style).toContain("background: ${themeVars.color.box.header};");
  });

  it("commits from GitHub's dialog in the editor's own form, keeping Forgejo's commit fields", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const editor = (name: string) => read("templates", "repo", "editor", `${name}.tmpl`);
    const commit = editor("commit_form");
    // The dialog is the commit form itself: inside the page's <form>, out of the unsaved-changes check.
    expect(commit).toContain('<dialog id="theme-commit-dialog" class="commit-form-wrapper theme-commit-dialog"');
    expect(commit).toContain('<div class="commit-form-wrapper theme-commit-box">');
    for (const contract of [
      'name="commit_summary"',
      'name="commit_message"',
      'name="signoff"',
      'class="js-quick-pull-choice-option" name="commit_choice" value="direct"',
      'class="js-quick-pull-choice-option" name="commit_choice" value="commit-to-new-branch"',
      'class="quick-pull-branch-name',
      'name="new_branch_name"',
      "js-quick-pull-normalization-info",
      'name="commit_mail_id"',
      'id="commit-button" type="submit"',
    ])
      expect(commit, contract).toContain(contract);
    // A refused branch name or email reopens the dialog over Forgejo's alert, so the dialog repeats it.
    expect(commit).toContain("{{if and $dialog (or .Err_NewBranchName .Err_CommitMailID) .Flash.ErrorMsg}}");
    // Commit changes… opens it everywhere but on the upload page, which keeps GitHub's commit box.
    for (const page of ["edit", "patch", "cherry_pick", "delete"])
      expect(editor(page), page).toContain('{{template "components/repository/editor/actions"');
    expect(editor("upload")).not.toContain("components/repository/editor/actions");
    expect(read("components", "repository", "editor", "actions.tmpl")).toContain(
      'command="show-modal" commandfor="theme-commit-dialog"'
    );
    // Forgejo's editor script reads these; "or Cancel" became the Cancel button.
    const edit = editor("edit");
    for (const hook of [
      'class="ui edit form"',
      'name="last_commit"',
      'name="page_has_posted"',
      'id="file-name"',
      'id="tree_path" name="tree_path"',
      '<div id="editor-bar">',
      'data-tab="diff"',
      'id="editor-find"',
      'id="edit_area" name="content"',
      '<dialog id="edit-empty-content-modal">',
    ])
      expect(edit, hook).toContain(hook);
    expect(edit).not.toContain("repo.editor.or");
    expect(read("components", "repository", "editor", "branch.tmpl")).not.toContain('class="section"');
    expect(read("templates", "base", "component_assets.tmpl")).toContain("/js/components/repository/editor/editor.js");
    expect(
      fs.existsSync(
        path.join(DIST_DIR, "forgejo", "public", "assets", "js", "components", "repository", "editor", "editor.js")
      )
    ).toBe(true);
  });

  it("lists forks in a box and shows GitHub's empty state without them", () => {
    const forks = fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "forks.tmpl"), "utf-8");
    expect(forks).toContain('<li class="theme-box-list-row theme-fork-row">');
    expect(forks).toContain(
      '"Key" "repo.forks.empty_title" "Fallback" (ctx.Locale.TrPluralString 0 "fork.n_forks" "0")'
    );
  });

  it("shows blame as GitHub's in the code view while keeping Forgejo's line and reblame hooks", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const blame = read("templates", "repo", "blame.tmpl");
    expect(blame).toContain('<nav class="repo-file-view-tabs"');
    expect(blame).toContain('{{ctx.Locale.Tr "repo.blame"}}');
    expect(blame).toContain('class="theme-blame-legend"');
    for (const hook of [
      'class="lines-commit"',
      'class="lines-blame-btn"',
      'href="{{$row.PreviousShaURL}}"',
      '<span id="L{{$row.RowNumber}}" data-line-number="{{$row.RowNumber}}"></span>',
      'class="lines-code blame-code chroma"',
      "unescape-button",
      "toggle-escape-button",
      'class="item ref-in-new-issue"',
      'class="item copy-line-permalink"',
      "repo.blame.ignore_revs",
    ])
      expect(blame).toContain(hook);
    expect(blame).toContain('<script src="{{AssetUrlPrefix}}/js/blame-age.js" defer></script>');
    expect(read("templates", "base", "component_assets.tmpl")).toContain("/css/components/pages/blame.css");
  });

  it("colours the file list's ages only in the templates and only while the admin's switch is on", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    // Linked beside view_list, which Forgejo renders again for the commits it loads into the list.
    const content = read("templates", "repo", "view_content.tmpl");
    const list = content.indexOf('{{template "repo/view_list" .}}');
    for (const link of [
      '<link rel="stylesheet" href="{{AssetUrlPrefix}}/css/repo-file-age.css">',
      '<script src="{{AssetUrlPrefix}}/js/repo-file-age.js" defer></script>',
    ]) {
      expect(content.indexOf(link)).toBeGreaterThan(list);
      expect(read("templates", "repo", "view_list.tmpl")).not.toContain(link);
    }
    const css = fs.readFileSync(
      path.join(DIST_DIR, "forgejo", "public", "assets", "css", "repo-file-age.css"),
      "utf-8"
    );
    const switchOn = "var(--custom-file-age-color, 0)";
    // Both the orange and the dimming scale with the switch, so 0 or unset leaves the muted colour at full opacity.
    expect(css).toContain(`var(--color-orange) calc(var(--theme-file-age-heat, 0%) * ${switchOn})`);
    expect(css).toContain(`opacity: calc(1 - var(--theme-file-age-dim, 0) * ${switchOn});`);
    // No default of its own: loaded after custom/header.tmpl, it would override the admin's :root.
    expect(css.replace(/\/\*[\s\S]*?\*\//g, "")).not.toMatch(/--custom-file-age-color\s*:/);
    expect(css).not.toContain("!important");
    expect(fs.existsSync(path.join(DIST_DIR, "forgejo", "public", "assets", "js", "repo-file-age.js"))).toBe(true);
    // The size-limited theme files stay as they were: none of this is built into them.
    for (const theme of fs.readdirSync(DIST_DIR).filter(name => /^theme-.+\.css$/.test(name)))
      expect(fs.readFileSync(path.join(DIST_DIR, theme), "utf-8"), theme).not.toContain("file-age");
  });

  it("lists Forgejo's repository size in the About sidebar only in the templates", () => {
    const sidebar = fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "home_sidebar_top.tmpl"), "utf-8");
    const row = sidebar.indexOf('class="flex-text-block repo-home-sidebar-size"');
    // Under the forks row, inside the block Forgejo's summary bar shows the size in: readable code, not an empty repository.
    expect(row).toBeGreaterThan(sidebar.indexOf('"fork.n_forks"'));
    expect(row).toBeLessThan(sidebar.indexOf('class="repo-mobile-summary'));
    expect(
      sidebar.lastIndexOf("{{if and (.Permission.CanRead $.UnitTypeCode) (not .IsEmptyRepo)}}", row)
    ).toBeGreaterThan(-1);
    // Forgejo's own size and Git/LFS tooltip, which Forgejo leaves out while the size is 0.
    expect(sidebar).toContain("{{$repoSize := ctx.Locale.TrSize .Repository.Size}}");
    expect(sidebar).toContain(
      '{{if not (eq .Repository.Size 0)}}data-tooltip-content="{{.Repository.SizeDetailsString ctx.Locale}}"{{end}}'
    );
    expect(sidebar).toContain(
      '{{svg "octicon-database"}} <span><b>{{$repoSize.PrettyNumber}}</b> {{$repoSize.TranslatedUnit}}</span>'
    );
    // Hidden unless the admin's switch gives the row the other rows' flex display; after Activity on phones.
    const pageCss = fs
      .readFileSync(
        path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "pages", "repository.css"),
        "utf-8"
      )
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\s+/g, "");
    expect(pageCss).toContain(
      ".repo-home-sidebar-metadata>.repo-home-sidebar-size{display:var(--custom-repo-size,none);}"
    );
    expect(pageCss).toContain(
      ".page-content.repository.file.list.repo-home-sidebar-metadata>a:has(.octicon-pulse),.page-content.repository.file.list.repo-home-sidebar-metadata>.repo-home-sidebar-size{order:5;}"
    );
    // No default of its own: loaded after custom/header.tmpl, it would override the admin's :root.
    expect(pageCss).not.toMatch(/--custom-repo-size:/);
    expect(pageCss).not.toMatch(/repo-home-sidebar-size[^{]*\{[^}]*!important/);
    // The size-limited theme files stay as they were: stylesheets-only installs keep Forgejo's summary bar and its size.
    for (const theme of fs.readdirSync(DIST_DIR).filter(name => /^theme-.+\.css$/.test(name)))
      expect(fs.readFileSync(path.join(DIST_DIR, theme), "utf-8"), theme).not.toMatch(
        /repo-home-sidebar-size|--custom-repo-size/
      );
  });

  it("shows the contribution heatmap over Home's feed only while --custom-home-heatmap is 1", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const home = read("templates", "user", "dashboard", "dashboard.tmpl");
    const feed = home.indexOf('<section class="github-home-feed"');
    const graph = home.indexOf('{{template "components/dashboard/heatmap/heatmap" .}}');
    // First in the feed column, over the Activities box; Forgejo's handler already loads its data.
    expect(graph).toBeGreaterThan(feed);
    expect(graph).toBeLessThan(home.indexOf("{{if .Feeds}}", feed));
    expect(
      fs.readFileSync(
        path.join(DIST_DIR, "forgejo", "templates", "components", "dashboard", "heatmap", "heatmap.tmpl"),
        "utf-8"
      )
    ).toContain('{{template "user/heatmap" .}}');
    // The profile and Home share one look for the graph, which only the templates' heatmap carries.
    expect(read("templates", "user", "heatmap.tmpl")).toContain(
      '<div id="user-heatmap" class="is-loading theme-heatmap"'
    );
    expect(read("templates", "base", "component_assets.tmpl")).toContain(
      '<link rel="stylesheet" href="{{AssetUrlPrefix}}/css/components/common/heatmap/heatmap.css">'
    );
    const graphCss = fs
      .readFileSync(
        path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "common", "heatmap", "heatmap.css"),
        "utf-8"
      )
      .replace(/\/\*[\s\S]*?\*\//g, "");
    expect(graphCss).toContain("#user-heatmap.theme-heatmap > .vch__container {");
    expect(graphCss).not.toContain("!important");
    for (const page of fs.readdirSync(path.join(ROOT_DIR, "styles", "pages")))
      expect(read("styles", "pages", page), page).not.toMatch(/#user-heatmap|vch__/);
    // No default anywhere in the pack: loaded after custom/header.tmpl, it would override the admin's :root.
    const packCss = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) return packCss(file);
        return entry.name.endsWith(".css") ? [file] : [];
      });
    for (const file of packCss(path.join(DIST_DIR, "forgejo", "public", "assets", "css")))
      expect(fs.readFileSync(file, "utf-8"), file).not.toMatch(/--custom-home-heatmap\s*:/);
    // The size-limited theme files stay as they were: stylesheets-only installs keep Forgejo's own dashboard heatmap.
    for (const theme of fs.readdirSync(DIST_DIR).filter(name => /^theme-.+\.css$/.test(name)))
      expect(fs.readFileSync(path.join(DIST_DIR, theme), "utf-8"), theme).not.toMatch(
        /theme-heatmap|--custom-home-heatmap/
      );
  });

  it("ships the file icons the generated mapping names, versioned, in their own folder of the template pack", async () => {
    const { buildFileIcons, fileIconModule, fileIconPackageDirectory } = await import("../scripts/fileIcons.ts");
    const assets = path.join(DIST_DIR, "forgejo", "public", "assets");
    const { mapping } = buildFileIcons(fileIconPackageDirectory(ROOT_DIR));
    const pkg = JSON.parse(fs.readFileSync(path.join(fileIconPackageDirectory(ROOT_DIR), "package.json"), "utf-8"));
    // The module in the pack is the generated one, never a copy kept in the repository.
    expect(
      fs.readFileSync(path.join(assets, "js", "components", "repository", "file-icon", "mapping.js"), "utf-8")
    ).toBe(fileIconModule(mapping, pkg.version));
    expect(fs.existsSync(path.join(ROOT_DIR, "components", "repository", "file-icon", "mapping.js"))).toBe(false);
    const named = new Set(
      [mapping.fileNames, mapping.fileExtensions, mapping.light.fileNames, mapping.light.fileExtensions].flatMap(
        table => Object.values(table).map(icon => `${icon}.svg`)
      )
    );
    const shipped = fs.readdirSync(path.join(assets, "img", "file-icons"));
    expect(new Set(shipped)).toEqual(new Set([...named, "LICENSE"]));
    // Nothing in Forgejo's own img/svg, which it reads at startup.
    expect(fs.readdirSync(path.join(assets, "img"))).toEqual(["file-icons"]);
    // The pinned version: Dependabot moves it, and each move regenerates the mapping and the icons.
    expect(JSON.parse(fs.readFileSync(path.join(ROOT_DIR, "package.json"), "utf-8")).devDependencies).toMatchObject({
      "material-icon-theme": pkg.version,
    });
    const packaging = fs.readFileSync(
      path.join(ROOT_DIR, ".github", "actions", "build-release-assets", "package.sh"),
      "utf-8"
    );
    expect(packaging).toContain('cp -R dist/forgejo/public/assets/img/. "$template_stage/public/assets/img/"');
    // The size-limited theme files stay as they were: none of this is built into them.
    for (const theme of fs.readdirSync(DIST_DIR).filter(name => /^theme-.+\.css$/.test(name)))
      expect(fs.readFileSync(path.join(DIST_DIR, theme), "utf-8"), theme).not.toMatch(
        /theme-file-icon|--custom-file-icons|file-icons\//
      );
  });

  it("gives Find a file the Go to file picker's look around Forgejo's find-file script", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const find = read("templates", "repo", "find", "files.tmpl");
    expect(find).toContain('<label class="theme-search-field theme-search-field-icon">');
    expect(find).toContain('id="repo-file-find-input"');
    expect(find).toContain('data-url-data-link="{{.DataLink}}" data-url-tree-link="{{.TreeLink}}"');
    expect(find).toContain('id="repo-find-file-table"');
    expect(find).toContain('id="repo-find-file-no-result"');
    expect(find).toContain('"repo.find_file.no_matching"');
    expect(read("styles", "pages", "find-file.css")).toContain("& > tbody > tr > td > a > .ui.text.red {");
    expect(read("templates", "base", "component_assets.tmpl")).toContain("/css/components/pages/find-file.css");
  });

  it("heads organization settings with the settings context, as personal settings", () => {
    const layout = fs.readFileSync(path.join(ROOT_DIR, "templates", "org", "settings", "layout_head.tmpl"), "utf-8");
    expect(layout).not.toContain('template "org/header"');
    expect(layout).toContain('template "components/common/settings/context"');
  });

  it("shows subscriptions and watched repositories in the notifications sidebar layout", () => {
    const read = (...parts: string[]) =>
      fs.readFileSync(path.join(ROOT_DIR, "templates", "user", "notification", ...parts), "utf-8");
    expect(read("notification_div.tmpl")).toContain('template "user/notification/sidebar"');
    const subscriptions = read("notification_subscriptions.tmpl");
    expect(subscriptions).toContain('template "user/notification/sidebar" dict "Data" . "Current" $current');
    expect(subscriptions).toContain('"Items" "user/notification/subscriptions_sort"');
    expect(read("sidebar.tmpl")).toContain('href="{{AppSubUrl}}/notifications/watching"');
  });

  it("gives a team GitHub's sidebar and underline tabs without Forgejo's teal button", () => {
    const read = (...parts: string[]) =>
      fs.readFileSync(path.join(ROOT_DIR, "templates", "org", "team", ...parts), "utf-8");
    const sidebar = read("sidebar.tmpl");
    expect(sidebar).not.toContain("teal");
    expect(sidebar).toContain('class="ui button theme-control theme-team-settings"');
    expect(read("navbar.tmpl")).toContain('<span class="theme-counter theme-counter-tab">{{.Team.NumMembers}}</span>');
  });

  it("keeps one repository list on the organization overview and offers creation in the empty state", () => {
    const read = (file: string) => fs.readFileSync(path.join(ROOT_DIR, "templates", file + ".tmpl"), "utf-8");
    const home = read("org/home");
    expect(home).toContain("{{else if and .CanCreateOrgRepo (not .RepoCount) (not .Repos)}}");
    expect(home).toContain('"Key" "org.first_repository"');
    expect(home.match(/"components\/repository\/results\/results"/g)).toHaveLength(1);
    expect(home.slice(home.indexOf('<aside class="org-overview-sidebar">'))).not.toMatch(/\.Repos\b|org\/repository/);
    for (const [file, placement] of [
      ["org/home", "first"],
      ["org/repository_list", "repositories"],
      ["user/profile_repository_search", "overview"],
    ]) {
      expect(read(file)).toContain(`{{template "org/repository_actions" dict "Data" . "Placement" "${placement}"}}`);
    }
    const actions = read("org/repository_actions");
    expect(actions.trim()).toMatch(/^[^<]*{{if \.Data\.CanCreateOrgRepo}}[\s\S]*{{end}}$/);
    expect(actions).toContain("/repo/create?org={{.Data.Org.ID}}");
    expect(actions).toContain('print AppSubUrl "/repo/migrate?org=" .Data.Org.ID');
    expect(actions).toContain('"Key" "org.new"');
    expect(actions.match(/not \.Data\.DisableMigrations/g)).toHaveLength(2);
  });

  it("gives organization actions a full row below the avatar and details on phones", () => {
    const header = fs.readFileSync(path.join(ROOT_DIR, "templates/org/header.tmpl"), "utf8");
    const styles = fs.readFileSync(path.join(ROOT_DIR, "styles/pages/organization.css"), "utf8");
    expect(header).toContain('ctx.AvatarUtils.Avatar .Org 100 "org-avatar"');
    expect(header.indexOf('class="org-actions"')).toBeGreaterThan(header.indexOf('class="text light meta"'));
    expect(header).toContain('{{template "org/follow_unfollow" .}}');
    expect(header).toMatch(/{{if \.IsOrganizationMember}}\s*<a [^>]*href="{{\.OrgLink}}\/dashboard"/);
    expect(styles).toMatch(
      /@media \(max-width: 767px\)[\s\S]*?\.org-identity \.org-actions \{\s*grid-column: 1 \/ -1;/
    );
    expect(styles).toContain("font-size: 22px;");
  });

  it("keeps Forgejo's organization blocks: team privacy, invitations, empty members and funding", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, "templates", "org", ...parts), "utf-8");
    // Only a team's members and the owners see who is in it; everyone else gets its description.
    const teams = read("team", "teams.tmpl");
    const gate = "{{if or (index $.DoerIsMember .ID) $.IsOrganizationOwner}}";
    const members = teams.indexOf('{{template "shared/user/avatarlink" dict "user" .}}');
    expect(members).toBeGreaterThan(teams.lastIndexOf(gate, members));
    expect(teams.lastIndexOf(gate, members)).toBeGreaterThan(teams.indexOf('{{ctx.Locale.Tr "view"}}'));
    expect(teams.slice(members)).toContain('{{ctx.Locale.Tr "org.teams.no_desc"}}');
    const home = read("home.tmpl");
    expect(home).toContain("{{if .Invite}}");
    expect(home).toContain('href="{{AppSubUrl}}/org/invite/{{.Invite.Token}}">{{ctx.Locale.Tr "org.view_invite"}}</a>');
    expect(read("member", "members.tmpl")).toMatch(
      /\{\{else\}\}\s*<div class="theme-empty theme-empty-compact">[\s\S]*?org\.members\.no_public_members/
    );
    const header = read("header.tmpl");
    expect(header).toContain('{{template "shared/donation_button" .}}');
    expect(header).toContain('{{template "shared/funding" .}}');
  });

  it("lists a team's members and repositories in box lists, with team settings in the settings layout", () => {
    const read = (...parts: string[]) =>
      fs.readFileSync(path.join(ROOT_DIR, "templates", "org", "team", ...parts), "utf-8");
    const members = read("members.tmpl");
    expect(members).toContain('<li class="theme-box-list-row theme-team-row">');
    // Forgejo's user search and removal confirmation keep their hooks.
    expect(members).toContain('id="search-user-box"');
    expect(members).toContain('data-modal-id="remove-team-member"');
    // Remove is a 28px small control in the row, not Forgejo's 40px button.
    expect(members).toContain('class="ui red button theme-control theme-control-small delete-button"');
    const repositories = read("repositories.tmpl");
    expect(repositories).toContain('id="search-repo-box" data-uid="{{.Org.ID}}"');
    expect(repositories).toContain('data-modal="#removeall-repos-modal"');
    // The sidebar's permission table keeps its two columns on a phone instead of Fomantic's stacked cells.
    expect(read("sidebar.tmpl")).toContain('<table class="ui unstackable table">');
    const form = read("new.tmpl");
    expect(form).toContain('class="ui container flex-container theme-settings theme-team-form"');
    // Custom access must stay the label right before the unit table, which Forgejo hides until it is ticked.
    expect(form).toMatch(
      /value="read"[^\n]*\n(?:[^\n]*\n){3}\s*<fieldset class="hide-unless-checked theme-team-units">/
    );
    // Delete team moves to a danger zone after the form, keeping its confirmation.
    expect(form.indexOf('data-modal-id="delete-team"')).toBeGreaterThan(form.indexOf("</form>"));
    expect(form).toContain('{{ctx.Locale.Tr "repo.settings.danger_zone"}}');
  });

  it("matches GitHub's package page, versions list and package settings", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const view = read("templates", "package", "view.tmpl");
    const sidebar = view.slice(view.indexOf('class="theme-package-sidebar"'));
    expect(view).toContain('class="theme-package-header-version"');
    // Every package type keeps its installation content and its details in the sidebar.
    for (const type of ["container", "generic", "npm", "maven", "pypi", "vagrant"]) {
      expect(view).toContain(`{{template "package/content/${type}" .}}`);
      expect(sidebar).toContain(`{{template "package/metadata/${type}" .}}`);
    }
    expect(sidebar.indexOf("packages.details")).toBeLessThan(sidebar.indexOf("packages.versions"));
    expect(sidebar).toContain('href="{{$.PackageDescriptor.PackageWebLink}}/versions"');
    expect(view).not.toContain("issue-content-right");
    const versions = read("templates", "user", "profile_package_versions.tmpl");
    expect(versions).toContain('<li class="theme-box-list-row">');
    expect(versions).toContain('name="tagged"');
    expect(versions).toContain(".Version.DownloadCount");
    const settings = read("templates", "package", "settings.tmpl");
    expect(settings).toContain('template "components/common/settings/context"');
    expect(settings).toContain('<form class="ui form theme-settings-inline-form" action="{{.Link}}" method="post">');
    expect(settings).toContain('<input type="hidden" name="action" value="delete">');
    expect(read("styles", "components", "repo", "packages.ts")).not.toContain(".issue-content-left");
  });

  it("lays out password recovery and activation like sign-in", () => {
    for (const page of ["forgot_passwd.tmpl", "reset_passwd.tmpl", "activate.tmpl"]) {
      const template = fs.readFileSync(path.join(ROOT_DIR, "templates", "user", "auth", page), "utf-8");
      expect(template, page).toContain('<div class="registration-panel">');
      expect(template, page).toContain('<img class="signin-logo"');
      expect(template, page).not.toContain("ui middle very relaxed page grid");
    }
  });

  it("lays out Home as GitHub's dashboard and shares its context with the dashboard lists", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, ...parts), "utf-8");
    const home = read("templates", "user", "dashboard", "dashboard.tmpl");
    expect(home).toContain('{{template "components/dashboard/context/context" dict "Data" . "Page" ""}}');
    expect(home).toContain('{{template "components/dashboard/context/pages" dict "Data" . "Current" "home"}}');
    expect(home).toContain('template "components/repository/picker/picker"');
    // With organizations, the repositories heading opens a menu that swaps in the organizations, chosen before paint.
    expect(home).toContain('"Items" "user/dashboard/home_lists"');
    expect(home).toContain("{{range .Orgs}}");
    expect(home).toContain('localStorage.getItem(key) === "organizations"');
    // Switching lists is not an unsaved change: Forgejo's leave-page warning skips the form.
    expect(home).toContain('<form class="ui form ignore-dirty github-home-list-form">');
    expect(read("templates", "user", "dashboard", "home_lists.tmpl")).toContain('"Value" "organizations"');
    expect(home).not.toContain('template "user/heatmap"');
    expect(home).not.toContain('template "user/dashboard/repolist"');
    // The feed in day groups beside the work rail; the profile keeps Forgejo's own feed.
    expect(home).toContain('{{template "components/dashboard/feed/feed" .}}');
    expect(home).toContain('{{template "components/dashboard/work/work" .}}');
    expect(home).not.toContain('template "user/dashboard/feeds"');
    const work = read("components", "dashboard", "work", "work.tmpl");
    // The rail keeps its column while it loads, unless it was empty last time.
    expect(work).toContain('aria-busy="true">');
    expect(work).toContain('localStorage.getItem(rail.dataset.key) === "empty"');
    expect(read("components", "dashboard", "work", "panel.tmpl")).toContain(" hidden>");
    expect(read("components", "repository", "milestone", "list.tmpl")).toContain('data-due="{{.DeadlineString}}"');
    for (const page of ["issues.tmpl", "milestones.tmpl"]) {
      const list = read("templates", "user", "dashboard", page);
      expect(list, page).toContain('template "components/dashboard/context/context"');
      expect(list, page).toContain('template "components/dashboard/context/pages"');
    }
    // The switch menu needs the template context: the page's Context has no avatar helper.
    expect(read("components", "dashboard", "context", "context.tmpl")).toContain('"Data" (dict "Context" ctx ');
    expect(fs.existsSync(path.join(ROOT_DIR, "templates", "user", "dashboard", "navbar.tmpl"))).toBe(false);
  });

  it("matches GitHub's repository About, visibility, and code-search details", () => {
    const headerStyle = fs.readFileSync(path.join(ROOT_DIR, "styles", "templates", "repo", "header.ts"), "utf-8");
    const headerTemplate = fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "home_header.tmpl"), "utf-8");
    const repoContentStyle = fs.readFileSync(path.join(ROOT_DIR, "styles", "pages", "repository.css"), "utf-8");
    const codeSearchStyle = fs.readFileSync(
      path.join(ROOT_DIR, "styles", "templates", "repo", "view_content.ts"),
      "utf-8"
    );
    const sidebarTemplate = fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "home_sidebar_top.tmpl"), "utf-8");

    expect(sidebarTemplate).toContain('ctx.Locale.Tr "repo.no_desc"');
    expect(headerTemplate).toContain("repository-visibility-label");
    expect(headerStyle).toContain("> .ui.label.repository-visibility-label");
    expect(repoContentStyle).toContain(".repo-home-sidebar-top > .repo-about-block");
    expect(repoContentStyle).toContain(".repo-about-block > .repo-about-heading");
    expect(repoContentStyle).toContain("> .repo-description.no-description");
    expect(repoContentStyle).toContain("font-style: italic;");
    expect(sidebarTemplate).toContain('name="topics" type="text" value="{{StringUtils.Join .Topics ","}}"');
    expect(repoContentStyle).toContain('input:is([name="description"], [name="website"], [name="topics"])');
    expect(codeSearchStyle).toContain("> .ui.dropdown.selection");
    expect(codeSearchStyle).toContain("border-radius: 0 !important;");
  });

  it("matches GitHub's latest-commit row while preserving Forgejo commit data", () => {
    const repoFilesStyle = fs.readFileSync(
      path.join(ROOT_DIR, "styles", "components", "repo", "repo_files.ts"),
      "utf-8"
    );
    const repoSidebarStyle = fs.readFileSync(
      path.join(ROOT_DIR, "styles", "components", "repo", "repo_sidebar.ts"),
      "utf-8"
    );
    const viewListStyle = fs.readFileSync(path.join(ROOT_DIR, "styles", "pages", "repository.css"), "utf-8");
    const viewListTemplate = fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "view_list.tmpl"), "utf-8");
    const latestCommitTemplate = fs.readFileSync(
      path.join(ROOT_DIR, "templates", "repo", "latest_commit_row.tmpl"),
      "utf-8"
    );
    const commitsListTemplate = fs.readFileSync(
      path.join(ROOT_DIR, "components", "repository", "commit-groups", "commit-groups.tmpl"),
      "utf-8"
    );
    const commitSubjectTemplate = fs.readFileSync(
      path.join(ROOT_DIR, "templates", "repo", "commit_message_subject.tmpl"),
      "utf-8"
    );

    expect(latestCommitTemplate).toContain('class="repo-latest-commit-row"');
    expect(latestCommitTemplate).toContain(
      '<h2 class="sr-only">{{ctx.Locale.Tr "repo.files.last_commit_message"}}</h2>'
    );
    expect(latestCommitTemplate).toContain('class="repo-latest-commit-primary"');
    expect(latestCommitTemplate).toContain('class="repo-latest-commit-avatar" tabindex="0"');
    expect(latestCommitTemplate).toContain('class="repo-latest-commit-author-card"');
    expect(latestCommitTemplate).toContain('printf "author:%s" $latestCommitAuthorName');
    expect(latestCommitTemplate).toContain('QueryEscape (printf "author:%s" $latestCommitAuthorName)');
    expect(latestCommitTemplate).toContain('class="repo-latest-commit-actions"');
    expect(latestCommitTemplate).toContain('{{printf "%.7s" .LatestCommit.ID.String}}');
    expect(latestCommitTemplate).toContain('template "repo/commit_statuses"');
    expect(latestCommitTemplate).toContain('template "repo/commit_message_subject"');
    expect(commitsListTemplate).toContain('template "repo/commit_list_item"');
    expect(fs.readFileSync(path.join(ROOT_DIR, "templates/repo/commit_list_item.tmpl"), "utf-8")).toContain(
      'template "repo/commit_message_subject"'
    );
    expect(commitSubjectTemplate).toContain('StringUtils.Cut .Summary " (#"');
    expect(commitSubjectTemplate).toContain('"class=\\"ref-issue\\""');
    expect(commitSubjectTemplate).toContain(
      "{{- RenderCommitMessageLinkSubject .Context $subject .CommitLink .Metas}} ({{$renderedReference}})"
    );
    expect(viewListTemplate).toContain('<span title="{{$commit.Message}}">{{template "repo/commit_message_subject"');
    expect(latestCommitTemplate).toContain('class="message-wrapper" title="{{.LatestCommit.Message}}"');
    expect(viewListTemplate).not.toContain('{{template "repo/latest_commit" .}}');
    expect(viewListTemplate).toContain('template "repo/latest_commit_row"');
    expect(viewListStyle).toContain("min-height: 52px;");
    expect(viewListStyle).toContain(".repo-latest-commit-row");
    expect(viewListStyle).toContain(".repo-latest-commit-row > .sr-only");
    expect(viewListStyle).toContain("clip: rect(0, 0, 0, 0);");
    expect(viewListStyle).toContain("min-height: 44px;");
    expect(viewListStyle).toContain("flex: 0 0 28px;");
    expect(viewListStyle.replace(/\s+/g, " ")).toContain(".repo-latest-commit-message > .message-wrapper a:hover");
    expect(viewListStyle).toContain("color: var(--github-fgColor-accent);");
    expect(viewListStyle).toContain(".repo-latest-commit-attribution:has(");
    expect(viewListStyle).toContain("margin-left: 8px;");
    expect(viewListStyle).toContain("#repo-files-table .repo-file-cell.name > svg");
    expect(viewListStyle).toContain("color: var(--color-text-light-1);");
    expect(viewListStyle).toContain("text-transform: capitalize;");
    // GitHub's language legend: 12px between entries, an 8px dot 8px before the name, 4px before the share.
    expect(repoSidebarStyle).toContain(".language-stats-details {");
    expect(repoSidebarStyle).toContain("gap: 3px 12px;");
    expect(repoSidebarStyle).toContain("margin-right: 8px;");
    expect(repoSidebarStyle).toContain("margin-right: 4px;");
    expect(repoFilesStyle).not.toContain("&.repo-file-last-commit");
  });

  it("gives the commit body toggle GitHub's look once, and keeps the signature out of the latest-commit bar", () => {
    const css = (file: string): string => fs.readFileSync(path.join(DIST_DIR, file), "utf-8");
    const template = (file: string): string => fs.readFileSync(path.join(ROOT_DIR, "templates", file), "utf-8");
    const latestCommitRow = template("repo/latest_commit_row.tmpl");
    const commitListItem = template("repo/commit_list_item.tmpl");
    const signBadge = template("repo/commit_sign_badge.tmpl");

    // One rule in every theme styles Forgejo's toggle and the latest-commit row's copy of it: GitHub's invisible 28px
    // button with the ellipsis octicon drawn over Forgejo's "..." text.
    const toggle = ".ui.button:is(.js-toggle-commit-body,.repo-latest-commit-details){";
    for (const theme of fs
      .readdirSync(DIST_DIR)
      .filter(name => /^theme-.+\.css$/.test(name) && !name.endsWith("-auto.css"))) {
      const themeCss = css(theme);
      expect(themeCss.split(toggle), `${theme} styles the commit body toggle once`).toHaveLength(2);
      const rule = themeCss.slice(themeCss.indexOf(toggle), themeCss.indexOf("}}", themeCss.indexOf(toggle)));
      expect(rule).toContain("width:28px");
      expect(rule).toContain("height:28px");
      expect(rule).toContain("font-size:0");
      expect(rule).toContain("&[aria-expanded=true]{background:var(--github-control-transparent-bgColor-active)}");
      expect(rule).toContain("M0 5.75C0 4.784.784 4 1.75 4h12.5"); // octicon-ellipsis
      // GitHub's latest-commit bar shows the hash alone; Forgejo's signature stays in the commit list.
      expect(themeCss).toContain(
        ".latest-commit>.sha.label.isSigned{&,&:hover{border-color:var(--color-light-border);"
      );
      expect(themeCss).toContain("&>.signature{display:none}");
    }
    // No page or component stylesheet keeps its own copy of the toggle.
    const assets = path.join(DIST_DIR, "forgejo", "public", "assets", "css");
    const sheets = fs.readdirSync(assets, { recursive: true }).map(String);
    for (const file of sheets.filter(name => name.endsWith(".css") && !path.basename(name).startsWith("theme-")))
      expect(fs.readFileSync(path.join(assets, file), "utf-8"), file).not.toMatch(
        /repo-latest-commit-details|js-toggle-commit-body|& \.ellipsis-button \{/
      );

    // Both templates render Forgejo's own button; the latest-commit row has no signature.
    expect(commitListItem).toContain(
      '<button class="ui button js-toggle-commit-body ellipsis-button" aria-expanded="false">...</button>'
    );
    expect(latestCommitRow).toContain(
      '<button class="ui button ellipsis-button repo-latest-commit-details" aria-expanded="false"'
    );
    expect(latestCommitRow).not.toContain("octicon-kebab-horizontal");
    expect(latestCommitRow).not.toContain("shabox_badge");
    expect(latestCommitRow).not.toContain("repo-latest-commit-signature");

    // The commit list's signature: GitHub's outlined 20px pill with the phrase or icon only, no signer avatar.
    expect(signBadge).not.toContain("AvatarUtils");
    const pill = fs.readFileSync(path.join(ROOT_DIR, "styles", "pages", "commit.css"), "utf-8");
    const badge = pill.slice(pill.indexOf(".ui.label.commit-sign-badge.gitea-github-theme-commit-sign-badge {"));
    expect(badge).toContain("height: 20px;");
    expect(badge).toContain("padding: 0 6px;");
    expect(badge).toContain("border-radius: 9999px;");
    expect(badge).toContain("font-size: 12px;");
    expect(badge).toContain("border-color: var(--github-borderColor-success-emphasis);");
    expect(badge).toContain("color: var(--github-fgColor-success);");
  });

  it("labels a commit's signature by the trust status that colours it (#367)", () => {
    const signBadge = fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "commit_sign_badge.tmpl"), "utf-8");

    // The instance's own key has no user, and a user's signature can be untrusted: who signed must not pick the label.
    expect(signBadge).not.toContain("SigningUser");
    const labels = signBadge.slice(signBadge.indexOf('<span class="ui label commit-sign-badge'));
    expect(
      labels.replace(/<span data-tooltip-content.*?"Key" "([^"]+)".*?<\/span>/g, "$1").replace(/\s+/g, "")
    ).toContain(
      '{{-if$verified-}}{{-ifeq$verification.TrustStatus"trusted"-}}commits.verified' +
        "{{-else-}}commits.partially_verified{{-end-}}{{-else-}}commits.unverified{{-end-}}"
    );
  });

  it("runs the divider beside the file tree down to the footer (#372)", () => {
    const css = fs.readFileSync(path.join(DIST_DIR, `${PREFIX}dark.css`), "utf-8");
    expect(css).toContain(".full.height:has(>.page-content.repo-has-source-browser){padding-bottom:0}");
    expect(css).toContain("#repo-source-browser>.repo-source-main{grid-area:1/3;min-width:0;padding:16px 16px 40px}");
  });

  it("runs the divider beside a commit's file tree down to the footer (#379)", () => {
    const css = fs.readFileSync(path.join(ROOT_DIR, "styles", "pages", "commit.css"), "utf-8");
    expect(css).toMatch(/\.full\.height:has\(> \.page-content\.commit-page\) \{\s*padding-bottom: 0;/);
    expect(css).toContain("padding: 24px 24px 0;");
    expect(css).toContain("padding: 16px 16px 0;");
  });

  it("wraps long diff lines inside their column between words, as GitHub does (#243)", () => {
    // The diff table has fixed columns: a line that does not wrap runs over the other half of a split diff.
    for (const install of [DIST_DIR, path.join(DIST_DIR, "forgejo", "public", "assets", "css")]) {
      const css = fs.readFileSync(path.join(install, `${PREFIX}light.css`), "utf-8");
      expect(css).toContain(" #diff-file-boxes .code-diff .code-inner{word-break:normal}");
      expect(css).not.toMatch(/\.code-diff \.code-inner\{[^}]*white-space/);
    }
  });

  it("ports the Forgejo commit page to GitHub's header, metadata card, and diff layout", () => {
    const commitPageStyle = fs.readFileSync(path.join(ROOT_DIR, "styles", "pages", "commit.css"), "utf-8");
    const commitPageTemplate = fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "commit_page.tmpl"), "utf-8");

    expect(commitPageTemplate).toContain('class="page-content repository diff commit-page"');
    expect(commitPageTemplate).toContain(
      'id="commit-title">{{ctx.Locale.Tr "repo.commit"}} <code>{{printf "%.7s" .CommitID}}'
    );
    expect(commitPageTemplate).toContain('class="commit-attribution"');
    expect(commitPageTemplate).toContain('class="commit-card"');
    expect(commitPageTemplate).toContain('class="commit-meta-row"');
    expect(commitPageTemplate).toContain('class="commit-stats-row"');
    expect(commitPageTemplate).toContain('data-clipboard-text="{{.CommitID}}"');
    expect(commitPageTemplate).toContain("{{if and .Commit.Signature .Verification.Verified}}");
    expect(commitPageTemplate).toContain('template "repo/diff/box"');
    expect(commitPageTemplate).not.toContain('template "repo/commit_header"');
    const diffBoxTemplate = fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "diff", "box.tmpl"), "utf-8");
    expect(diffBoxTemplate).toContain('class="diff-file-tree-panel not-mobile"');
    expect(diffBoxTemplate).toContain('class="diff-file-tree-scroll"');
    expect(diffBoxTemplate).toContain('class="diff-file-tree-controls"');
    expect(diffBoxTemplate).toContain('id="diff-file-tree"');
    expect(diffBoxTemplate).toContain('id="diff-content-container"');
    expect(diffBoxTemplate).toContain('class="diff-detail-box diff-box diff-content-controls"');
    expect(diffBoxTemplate).toContain('class="diff-content-controls-left"');
    expect(diffBoxTemplate).toContain('class="diff-content-controls-right diff-detail-actions button-row"');
    expect(diffBoxTemplate).toContain('class="diff-content-body"');
    expect(diffBoxTemplate).toContain(
      "const diffTreeVisible = localStorage?.getItem('diff_file_tree_visible') !== 'false';"
    );
    const diffViewStyle = fs.readFileSync(path.join(ROOT_DIR, "styles", "components", "repo", "diff_view.ts"), "utf8");
    expect(diffViewStyle).toContain("min-height: 40px;");
    expect(commitPageStyle).not.toContain("repository-content-header");
    expect(diffBoxTemplate).toContain('template "repo/diff/file_header"');
    expect(commitPageTemplate).toContain('template "repo/diff/change_summary"');
    // Forgejo's signature details, which commit_header shows below the commit, as a row of the card.
    expect(commitPageTemplate).toContain('class="commit-signature-row {{$signClass}}"');
    expect(commitPageTemplate).toContain('ctx.Locale.Tr "repo.commits.signed_by_untrusted_user_unmatched"');
    expect(commitPageTemplate).toContain("{{.Verification.SigningKey.PaddedKeyID}}");
    expect(commitPageTemplate).toContain("{{.Verification.SigningSSHKey.Fingerprint}}");
    expect(commitPageStyle).toContain(".commit-signature-row.sign-warning .commit-signature-icon");
  });

  it("opens every show-modal target as a <dialog>, which Forgejo 17's show-modal calls showModal() on", () => {
    // Targets a theme template triggers but Forgejo's own, unchanged templates render.
    const upstreamDialogs = new Set(["push-mirror-edit-modal"]);
    const templates = ["templates", "components"].flatMap(dir =>
      fs
        .readdirSync(path.join(ROOT_DIR, dir), { recursive: true })
        .map(String)
        .filter(file => file.endsWith(".tmpl"))
        .map(file => fs.readFileSync(path.join(ROOT_DIR, dir, file), "utf-8"))
    );
    const source = templates.join("\n");
    // Template ids such as "edit-project-column-modal-{{.ID}}" are compared up to their first action.
    const idPrefix = (id: string) => id.split("{{")[0];
    const dialogIds = [...source.matchAll(/<dialog\b[^>]*\bid="([^"]+)"/g)].map(match => idPrefix(match[1]));
    const modalIds = [...source.matchAll(/<div\b[^>]*\bclass="[^"]*\bmodal\b[^"]*"[^>]*\bid="([^"]+)"/g)].map(match =>
      idPrefix(match[1])
    );
    const targets = templates.flatMap(template =>
      [...template.matchAll(/<[a-z]+\b[^>]*\bshow-modal\b[^>]*>/g)].flatMap(match =>
        [...match[0].matchAll(/\bdata-modal="#([^"]+)"/g)].map(target => idPrefix(target[1]))
      )
    );

    expect(targets).toContain("cherry-pick-modal");
    expect(targets).toContain("delete-note-modal");
    for (const target of new Set(targets)) {
      if (upstreamDialogs.has(target)) continue;
      expect(modalIds, `#${target} is a Fomantic modal`).not.toContain(target);
      expect(dialogIds, `#${target} has no <dialog>`).toContain(target);
    }
  });

  it("keeps the adapted repository and commit layouts bounded at phone breakpoints", () => {
    const headerStyle = fs.readFileSync(path.join(ROOT_DIR, "styles", "templates", "repo", "header.ts"), "utf-8");
    // The home, file list and toolbar rules of the theme's repository templates.
    const repositoryStyle = fs.readFileSync(path.join(ROOT_DIR, "styles", "pages", "repository.css"), "utf-8");
    const commitPageStyle = fs.readFileSync(path.join(ROOT_DIR, "styles", "pages", "commit.css"), "utf-8");

    for (const style of [headerStyle, repositoryStyle, commitPageStyle]) {
      expect(style).toContain("@media (max-width: 767.98px)");
    }

    // GitHub keeps its 16px gutter on phones and drops the tab icons there.
    expect(headerStyle).not.toContain("padding-left: 8px;");
    expect(headerStyle).toContain(".overflow-menu-items > .item > svg {");
    expect(headerStyle).toContain(".repo-buttons");
    expect(repositoryStyle).toContain("> .repo-button-row-left");
    expect(repositoryStyle).toContain("> .repo-button-row-right");
    expect(repositoryStyle).toContain("width: 100%;");
    expect(repositoryStyle).toContain("max-height: calc(100vh - 48px);");
    expect(repositoryStyle).toContain("grid-template-columns: 100%;");
    expect(repositoryStyle).toContain("max-width: none;");
    expect(commitPageStyle).toContain("overflow-x: auto;");
    expect(commitPageStyle).toContain(".commit-meta-row");
    expect(commitPageStyle).toContain("flex-direction: column;");
  });

  it("keeps the issue list filters and bulk actions on one row with GitHub's overflow menu, and grows the bar when it wraps", () => {
    // Forgejo wraps the bar when its contents do not fit, at any width: no install may fix its height.
    for (const file of ["issue_list.ts", "issue_overview.ts"]) {
      const style = fs.readFileSync(path.join(ROOT_DIR, "styles", "components", "issues", file), "utf-8");
      expect(style).toContain("min-height: 48px;");
      expect(style).not.toMatch(/[^-]height: 48px;/);
      expect(style).not.toMatch(/\.issue-list-toolbar \{[^}]*height: auto;/);
    }
    const page = fs.readFileSync(path.join(ROOT_DIR, "styles", "pages", "issue-list.css"), "utf-8");
    // The bulk actions (#issue-actions) replace the filters while issues are ticked and keep their row.
    const bars = String.raw`:is\(#issue-filters, #issue-actions\)`;
    expect(page).toMatch(
      new RegExp(String.raw`${bars} > \.issue-list-toolbar-right \{[^}]*flex: 1 1 32px;[^}]*min-width: 0;`)
    );
    expect(page).toMatch(
      new RegExp(String.raw`${bars} > \.issue-list-toolbar-right > \.filter\.menu \{[^}]*flex-wrap: nowrap;`)
    );
    for (const template of [
      "repo/issue/filters.tmpl",
      "repo/issue/filter_actions.tmpl",
      "user/dashboard/issues.tmpl",
    ]) {
      const markup = fs.readFileSync(path.join(ROOT_DIR, "templates", template), "utf-8");
      const row = markup.slice(markup.indexOf('<div class="ui secondary filter menu" data-theme-overflow>'));
      expect(row.length, template).toBeLessThan(markup.length);
      expect(row).toContain('{{template "components/common/overflow/overflow" dict}}');
    }
    // Both bars show Open and Closed the same way, as GitHub's tabs with their counters.
    const list = fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "issue", "list.tmpl"), "utf-8");
    const actions = list.slice(list.indexOf('<div id="issue-actions"'));
    expect(actions.length).toBeLessThan(list.length);
    expect(actions).toContain('{{template "repo/issue/openclose" dict "." . "themeList" $themeList}}');
    // The overflow menu takes the filters from the end of the row, so the template holds them in GitHub's order.
    const filters = fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "issue", "filter_list.tmpl"), "utf-8");
    expect(filters.indexOf("<!-- Author -->")).toBeLessThan(filters.indexOf("<!-- Label -->"));
    const overview = fs.readFileSync(
      path.join(ROOT_DIR, "styles", "components", "issues", "issue_overview.ts"),
      "utf-8"
    );
    expect(overview).not.toContain("order: -1;");
  });

  it("keeps adapted templates in the standard template tree", () => {
    for (const template of requiredTemplates) {
      expect(fs.existsSync(path.join(ROOT_DIR, "templates", template)), `missing template: ${template}`).toBe(true);
    }
  });

  it("passes the heatmap every locale string Forgejo's heatmap.js reads", () => {
    const heatmapTemplate = fs.readFileSync(path.join(ROOT_DIR, "templates", "user", "heatmap.tmpl"), "utf-8");

    expect(heatmapTemplate).toContain("data-heatmap-data");
    for (const key of [
      "total-contributions",
      "contributions-zero",
      "contributions-format",
      "contributions-one",
      "contributions-few",
      "more",
      "less",
    ])
      expect(heatmapTemplate).toContain(`data-locale-${key}=`);
  });

  it("renders the navbar stopwatch as Forgejo's stopwatch.js expects", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, "templates", ...parts), "utf-8");
    const navbar = read("base", "head_navbar.tmpl");
    const icons = read("base", "head_navbar_icons.tmpl");
    const drawer = read("base", "navbar_drawer.tmpl");

    // One trigger, rendered while no stopwatch runs so a stopwatch started in another tab can show it.
    expect(navbar.match(/"Stopwatch" true/g)).toHaveLength(1);
    expect(icons).toContain(
      'class="item active-stopwatch-trigger {{$itemExtraClass}}{{if not $data.ActiveStopwatch}} tw-hidden{{end}}"'
    );
    // A tooltip on the trigger would replace the popup in its tippy, as upstream avoids too.
    expect(icons).toContain('data-tippy-content="{{ctx.Locale.Tr "active_stopwatch"}}"');
    expect(navbar).toContain("{{if and .IsSigned (not .HideNavbarLinks) EnableTimetracking}}");
    for (const name of [
      "active-stopwatch-popup",
      "stopwatch-link",
      "stopwatch-issue",
      "stopwatch-commit",
      "stopwatch-cancel",
    ])
      expect(navbar).toContain(`class="${name}`);
    expect(navbar).toContain('stopwatch-time tw-m-0" data-seconds="{{.ActiveStopwatch.Seconds}}"');
    expect(drawer).toContain('{{if and EnableTimetracking .ActiveStopwatch}}<a href="{{.ActiveStopwatch.IssueLink}}">');
  });

  it("links the documentation through AppDocsURL", () => {
    const templates = ["templates", "components"].flatMap(dir =>
      fs
        .readdirSync(path.join(ROOT_DIR, dir), { recursive: true, encoding: "utf-8" })
        .filter(file => file.endsWith(".tmpl"))
        .map(file => path.join(ROOT_DIR, dir, file))
    );

    for (const file of templates)
      expect(fs.readFileSync(file, "utf-8"), path.relative(ROOT_DIR, file)).not.toContain("forgejo.org/docs");
  });

  it("matches GitHub's sign-in form structure", () => {
    const signInTemplate = fs.readFileSync(
      path.join(ROOT_DIR, "templates", "user", "auth", "signin_inner.tmpl"),
      "utf-8"
    );
    const oauthTemplate = fs.readFileSync(
      path.join(ROOT_DIR, "templates", "user", "auth", "oauth_container.tmpl"),
      "utf-8"
    );

    expect(signInTemplate).toContain("signin-field-label");
    expect(signInTemplate).toContain("signin-logo");
    expect(signInTemplate).toContain('role="heading" aria-level="1"');
    expect(signInTemplate).toContain('aria-level="1">{{ctx.Locale.Tr "sign_in"}}</div>');
    expect(signInTemplate).not.toContain('class="required field');
    // Forgejo's Remember this device: the session outlives the browser only when it is checked.
    expect(signInTemplate).toContain('<input name="remember" type="checkbox"> {{ctx.Locale.Tr "auth.remember_me"}}');
    expect(signInTemplate).toContain('href="{{AppSubUrl}}/user/forgot_password"');
    expect(oauthTemplate).toContain('{{ctx.Locale.Tr "sign_in_with_provider" $provider.DisplayName}}');
  });

  it("keeps registration form and account-linking contracts while sharing the auth presentation", () => {
    const auth = path.join(ROOT_DIR, "templates", "user", "auth");
    const page = fs.readFileSync(path.join(auth, "signup.tmpl"), "utf-8");
    const form = fs.readFileSync(path.join(auth, "signup_inner.tmpl"), "utf-8");
    expect(page).toContain('{{template "user/auth/signup_inner" .}}');
    expect(form).toContain('action="{{.SignUpLink}}" method="post"');
    for (const field of ["user_name", "email", "password", "retype"]) {
      expect(form).toContain(`name="${field}"`);
      expect(form).toContain(`value="{{.${field}}}"`);
      expect(form).toContain(`for="${field}"`);
    }
    expect(form).toContain(".DisableRegistrationReason");
    expect(form).toContain("{{if .DisableRegistration}}");
    expect(form).toContain("{{if not .DisablePassword}}");
    expect(form).toContain(".LinkAccountModeRegister");
    expect(form).toContain('"auth.oauth_signup_title"');
    expect(form).toContain('"auth.oauth_signup_submit"');
    expect(form).toContain('{{template "custom/signup_top"}}');
    expect(form).toContain('{{template "user/auth/captcha" .}}');
    expect(form).toContain('{{template "user/auth/oauth_container" .}}');
    expect(form).toContain('{{template "base/alert" .}}');
    expect(form.match(/autocomplete="new-password" required/g)).toHaveLength(2);
    expect(form).toContain('class="ui form{{if not .LinkAccountMode}} ignore-dirty{{end}}"');
    expect(form).toContain('"auth.hint_login" (printf "%s/user/login" AppSubUrl)');
    expect(form).toContain('class="signin-branding"');
    expect(form).toContain('class="signin-logo"');
    expect(form).toContain('class="signin-footer"');
    expect(form).not.toContain("ui top attached header");
    // A site-wide username prefix stays visible before the field, with Forgejo's note on it.
    expect(form).toContain('<div class="ui label">{{.UsernamePrefix}}</div>');
    expect(form).toContain('"auth.signup.username.prefix.info" .UsernamePrefix');
  });

  it("preserves Forgejo's native two-factor form contracts in the shared challenge layout", () => {
    const authDirectory = path.join(ROOT_DIR, "templates", "user", "auth");
    const challenge = fs.readFileSync(path.join(authDirectory, "twofa_challenge.tmpl"), "utf-8");

    for (const [file, recovery] of [
      ["twofa.tmpl", "false"],
      ["twofa_scratch.tmpl", "true"],
    ]) {
      const page = fs.readFileSync(path.join(authDirectory, file), "utf-8");
      expect(page).toContain(`"user/auth/twofa_challenge" (dict "ctxData" . "Recovery" ${recovery})`);
      expect(page).toContain('{{template "base/head" .}}');
      expect(page).toContain('{{template "base/footer" .}}');
    }

    expect(challenge).toContain('action="{{.Link}}" method="post"');
    expect(challenge).toContain('{{template "base/alert" .}}');
    expect(challenge).toContain('id="passcode" name="passcode" type="text"');
    expect(challenge).toContain('autocomplete="one-time-code"');
    expect(challenge).toContain('inputmode="numeric" pattern="[0-9]*" autofocus required');
    expect(challenge).toContain('id="token" name="token" type="text"');
    expect(challenge).toContain('autocomplete="off" autocapitalize="none" spellcheck="false" autofocus required');
    expect(challenge).toContain('aria-label="{{ctx.Locale.Tr "passcode"}}"');
    expect(challenge).toContain('aria-label="{{ctx.Locale.Tr "auth.scratch_code"}}"');
    expect(challenge).toContain('href="{{AppSubUrl}}/user/two_factor"');
    expect(challenge).toContain('href="{{AppSubUrl}}/user/two_factor/scratch"');
    expect(challenge).not.toContain('class="page-content user signin');
    expect(challenge).not.toContain("tw-max-w-2xl");
  });

  it("centres the error pages as GitHub's, with the 500 page linking the site stylesheet itself", () => {
    const read = (...parts: string[]) => fs.readFileSync(path.join(ROOT_DIR, "templates", ...parts), "utf-8");
    const notFound = read("status", "404.tmpl");
    expect(notFound).toContain('<section class="theme-status">');
    expect(notFound).toContain('{{ctx.Locale.Tr "error.not_found.title"}}');
    expect(notFound).toContain('{{if .NotFoundPrompt}}{{.NotFoundPrompt}}{{else}}{{ctx.Locale.Tr "error404"}}{{end}}');
    expect(notFound).toContain('href="{{.NotFoundGoBackURL}}"');
    expect(notFound).toContain('{{if .IsRepo}}{{template "repo/header" .}}{{end}}');
    expect(notFound).toContain('action="{{AppSubUrl}}/explore/repos" method="get" role="search"');
    // GitHub's scene is optional: it waits in a template until the switch is 1, and hides from screen readers.
    expect(notFound).toContain('{{template "status/404_scene" .}}');
    const scene = read("status", "404_scene.tmpl");
    expect(scene.indexOf("<template>")).toBeLessThan(scene.indexOf('class="theme-404-scene" aria-hidden="true"'));
    expect(scene).toContain('getPropertyValue("--custom-404-scene").trim()) !== 1) return;');
    const quota = read("status", "413.tmpl");
    expect(quota).toContain('{{ctx.Locale.Tr "error413"}}');
    for (const page of [notFound, quota]) {
      expect(page).toContain('href="{{AppDocsURL "/"}}"');
      expect(page).not.toContain("https://forgejo.org/docs");
    }

    const serverError = read("status", "500.tmpl");
    expect(serverError).toContain('{{template "base/head_style" .}}');
    expect(serverError).toContain('href="{{AssetUrlPrefix}}/css/components/pages/site.css"');
    expect(serverError).toContain("<pre>{{.ErrorMsg}}</pre>");
    expect(serverError).toContain("document.querySelector('.page-content .page-content.status-page-500')");
    expect(serverError).not.toContain('template "base/head"');

    const assets = read("base", "component_assets.tmpl");
    expect(assets).toContain('href="{{AssetUrlPrefix}}/css/components/pages/site.css"');
    expect(
      fs.existsSync(path.join(DIST_DIR, "forgejo", "public", "assets", "css", "components", "pages", "site.css"))
    ).toBe(true);
  });

  it("gives the signed-out home a hero with Forgejo's register and sign-in actions", () => {
    const home = fs.readFileSync(path.join(ROOT_DIR, "templates", "home.tmpl"), "utf-8");
    expect(home).toContain('<section class="theme-home-hero">');
    expect(home).toContain("{{if .ShowRegistrationButton}}");
    expect(home).toContain('href="{{AppSubUrl}}/user/sign_up">{{ctx.Locale.Tr "register"}}</a>');
    expect(home).toContain('href="{{AppSubUrl}}/user/login">{{ctx.Locale.Tr "sign_in"}}</a>');
    expect(home).toContain('{{template "home_forgejo" .}}');
  });

  it("lists stargazers and watchers in the profile's people rows", () => {
    const cards = fs.readFileSync(path.join(ROOT_DIR, "templates", "repo", "user_cards.tmpl"), "utf-8");
    expect(cards).toContain('<section class="theme-box-list-page theme-people user-cards">');
    expect(cards).toContain('<ol class="profile-person-list">');
    expect(cards).toContain("{{ctx.AvatarUtils.Avatar . 75}}");
    expect(cards).toContain("<h3>{{.CardsNoneMsg}}</h3>");
    expect(cards).toContain('{{template "base/paginate" .}}');
    const people = fs.readFileSync(path.join(ROOT_DIR, "styles", "pages", "profile-subpages.css"), "utf-8");
    expect(people).toContain(":is(.github-profile, .github-org, .theme-people) .profile-person {");
    expect(people).toContain(
      ":is(.github-profile .profile-content, .github-org .profile-content, .theme-people) .page.buttons {"
    );
  });

  it("keeps account linking and OAuth authorization contracts in the sign-in column", () => {
    const read = (file: string) => fs.readFileSync(path.join(ROOT_DIR, "templates", "user", "auth", file), "utf-8");
    const link = read("link_account.tmpl");
    expect(link).toContain('<div class="tabular menu theme-switch">');
    for (const tab of ["auth-link-signup-tab", "auth-link-signin-tab"]) {
      expect(link).toContain(`data-tab="${tab}"`);
    }
    expect(link).toContain('{{template "user/auth/signup_inner" .}}');
    expect(link).toContain('{{template "user/auth/signin_inner" .}}');
    expect(link).toContain("{{if not .AllowOnlyInternalRegistration}}");

    const grant = read("grant.tmpl");
    expect(grant).toContain('method="post" action="{{AppSubUrl}}/login/oauth/grant"');
    for (const field of ["client_id", "state", "scope", "nonce", "redirect_uri"]) {
      expect(grant).toContain(`<input type="hidden" name="${field}"`);
    }
    expect(grant).toContain('id="authorize-app" name="granted" value="true"');
    expect(grant).toContain('name="granted" value="false"');
    expect(grant).toContain(".ApplicationRedirectDomainHTML");
    expect(read("grant_error.tmpl")).toContain("{{.Error.ErrorDescription}}");
  });

  it("keeps the abuse report's fields in a GitHub form page", () => {
    const report = fs.readFileSync(path.join(ROOT_DIR, "templates", "moderation", "new_abuse_report.tmpl"), "utf-8");
    expect(report).toContain('<form class="ui form" action="{{.Link}}" method="post">');
    for (const field of ["content_id", "content_type", "abuse_category", "remarks"]) {
      expect(report).toContain(`name="${field}"`);
    }
    expect(report).toContain("<fieldset{{if not .ContentID}} disabled{{end}}>");
    expect(report).toContain('<a class="ui cancel button theme-control theme-control-wide" href="{{$.CancelLink}}">');
    expect(report).toContain('<button class="ui primary button theme-control theme-control-wide">');
    const form = fs.readFileSync(path.join(ROOT_DIR, "components", "common", "form", "form.css"), "utf-8");
    expect(form).toContain(".page-content.moderation.new-report");
    expect(form).toContain(":is(.field.error, label.error) > .theme-select-wrap > select {");
    expect(form).toContain("border-color: var(--color-error-border);");
  });
});

describe("auto 主题 CSS 内容验证", () => {
  for (const fileName of AUTO_THEME_FILES) {
    describe(fileName, () => {
      let css: string;

      beforeAll(() => {
        css = fs.readFileSync(path.join(DIST_DIR, fileName), "utf-8");
      });

      it("文件非空", () => {
        expect(css.length, `${fileName} 不应为空文件`).toBeGreaterThan(0);
      });

      it("包含 @import 和 prefers-color-scheme 媒体查询", () => {
        const hasImport = css.includes("@import");
        const hasMediaQuery = css.includes("prefers-color-scheme");
        expect(hasImport && hasMediaQuery, `${fileName} 应包含 @import 和 prefers-color-scheme`).toBe(true);
      });
    });
  }
});

describe("暗/亮主题语义验证", () => {
  /** 从文件名推断是否为暗色主题 */
  function isDarkTheme(fileName: string): boolean {
    if (fileName.includes("-light")) return false;
    if (fileName.includes("-latte")) return false;
    return true; // dark, soft-dark, mocha, frappe, macchiato 等默认为暗色
  }

  for (const fileName of SOLID_THEME_FILES) {
    it(`${fileName}: color-scheme 与主题类型匹配`, () => {
      const css = fs.readFileSync(path.join(DIST_DIR, fileName), "utf-8");
      const dark = isDarkTheme(fileName);

      if (dark) {
        expect(css, `${fileName} 暗色主题应包含 color-scheme: dark`).toMatch(/color-scheme:\s*dark/);
      } else {
        expect(css, `${fileName} 亮色主题应包含 color-scheme: light`).toMatch(/color-scheme:\s*light/);
      }
    });
  }
});

// ============================================================================
// CSS 文件大小增长限制 — 防止意外膨胀
// ============================================================================

/** 单文件大小上限 */
const SIZE_LIMITS = {
  /** auto 主题仅有 @import + 元信息，应保持极小 */
  AUTO_MAX: 1 * 1024, // 1 KB
  /** 非 auto 主题包含完整主题变量 + 公共样式，当前约 207-216 KB */
  SOLID_MAX: 220 * 1024, // 220 KB (给予主题页面样式增长空间)
  /** 所有 CSS 文件总大小上限，当前约 2.6 MB */
  TOTAL_MAX: 5 * 1024 * 1024, // 5 MB
} as const;

describe("CSS 文件大小限制", () => {
  it("所有 auto 主题文件大小 < 1KB", () => {
    const oversized: string[] = [];
    for (const fileName of AUTO_THEME_FILES) {
      const size = fs.statSync(path.join(DIST_DIR, fileName)).size;
      if (size >= SIZE_LIMITS.AUTO_MAX) {
        oversized.push(`${fileName}: ${(size / 1024).toFixed(1)}KB`);
      }
    }
    expect(
      oversized,
      `以下 auto 主题文件体积超过 ${SIZE_LIMITS.AUTO_MAX / 1024}KB 上限:\n${oversized.join("\n")}`
    ).toEqual([]);
  });

  it("所有非 auto 主题文件大小 < 220KB", () => {
    const oversized: string[] = [];
    for (const fileName of SOLID_THEME_FILES) {
      const size = fs.statSync(path.join(DIST_DIR, fileName)).size;
      if (size >= SIZE_LIMITS.SOLID_MAX) {
        oversized.push(`${fileName}: ${(size / 1024).toFixed(1)}KB`);
      }
    }
    expect(
      oversized,
      `以下非 auto 主题文件体积超过 ${SIZE_LIMITS.SOLID_MAX / 1024}KB 上限:\n${oversized.join("\n")}`
    ).toEqual([]);
  });

  it("所有 CSS 文件总大小 < 5MB", () => {
    let totalSize = 0;
    for (const fileName of EXPECTED_THEME_FILES) {
      totalSize += fs.statSync(path.join(DIST_DIR, fileName)).size;
    }
    expect(
      totalSize,
      `CSS 文件总大小 ${(totalSize / 1024 / 1024).toFixed(2)}MB 超过 ${SIZE_LIMITS.TOTAL_MAX / 1024 / 1024}MB 上限`
    ).toBeLessThan(SIZE_LIMITS.TOTAL_MAX);
  });
});

describe("README documents the custom variables", () => {
  /** Reads one `###`/`####` section of README.md, up to the next heading of the same or a higher level. */
  const readmeSection = (heading: string) => {
    const readme = fs.readFileSync(path.join(ROOT_DIR, "README.md"), "utf-8");
    const level = heading.match(/^#+/)![0].length;
    const start = readme.indexOf(`\n${heading}\n`);
    expect(start, `README.md has no "${heading}" section`).toBeGreaterThanOrEqual(0);
    const rest = readme.slice(start + heading.length + 2);
    const end = rest.search(new RegExp(`^#{1,${level}} `, "m"));
    return end === -1 ? rest : rest.slice(0, end);
  };

  it("documents every --custom-* variable the theme and the templates pack read exactly once", () => {
    const assets = path.join(DIST_DIR, "forgejo", "public", "assets");
    // The pack's templates count too: an inline script, such as Home's heatmap switch, reads its variable there.
    const templates = path.join(DIST_DIR, "forgejo", "templates");
    const sources = [
      ...fs
        .readdirSync(DIST_DIR)
        .filter(name => name.endsWith(".css"))
        .map(name => path.join(DIST_DIR, name)),
      ...fs
        .readdirSync(assets, { recursive: true, encoding: "utf-8" })
        .filter(name => /\.(css|js)$/.test(name))
        .map(name => path.join(assets, name)),
      ...fs
        .readdirSync(templates, { recursive: true, encoding: "utf-8" })
        .filter(name => name.endsWith(".tmpl"))
        .map(name => path.join(templates, name)),
    ];
    const read = new Set(sources.flatMap(file => fs.readFileSync(file, "utf-8").match(/--custom-[a-z0-9-]+/g) ?? []));
    expect(read.size).toBeGreaterThan(0);

    const table = [...readmeSection("### CSS Variables").matchAll(/^\| (--custom-[a-z0-9-]+) /gm)].map(
      match => match[1]
    );
    const switchBlock = readmeSection("#### Optional Features").match(/```html\n([\s\S]*?)```/);
    expect(switchBlock, "Optional Features has no html code block").not.toBeNull();
    const switches = [...switchBlock![1].matchAll(/^\s*(--custom-[a-z0-9-]+):/gm)].map(match => match[1]);

    const documented = [...table, ...switches];
    const wrong = [...read]
      .sort()
      .map(name => [name, documented.filter(entry => entry === name).length] as const)
      .filter(([, count]) => count !== 1)
      .map(([name, count]) => `${name}: documented ${count} times`);
    expect(wrong, "each variable belongs once in the CSS Variables table or the Optional Features block").toEqual([]);

    const unread = [...new Set(documented)].filter(name => !read.has(name)).sort();
    expect(unread, "README documents variables that no theme file or templates pack file reads").toEqual([]);
  });
});
