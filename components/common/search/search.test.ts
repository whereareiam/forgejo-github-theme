import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const component = "components/common/search/search.tmpl";

const templates = ["templates", "components"].flatMap(directory =>
  readdirSync(join(root, directory), { recursive: true })
    .map(file => `${directory}/${String(file)}`)
    .filter(file => file.endsWith(".tmpl"))
);

describe("shared search field", () => {
  it("leaves the focus ring to the field, so no inset border shows inside it", () => {
    const css = readFileSync(join(root, "components/common/search/search.css"), "utf-8");
    expect(css).toContain(':is(.ui.form, body) .theme-search-field input[type="search"]:is(:focus, :focus-visible) {');
    expect(css).toMatch(/:focus-visible\) \{[^}]*box-shadow: none;/);
  });

  it("is the only template that writes a search input", () => {
    const own = templates.filter(file => /type="search"/.test(readFileSync(join(root, file), "utf8")));
    expect(own).toEqual([component]);
  });

  it("keeps search queries out of Forgejo's unsaved changes warning", ({ expect }) => {
    for (const file of templates) {
      const source = readFileSync(join(root, file), "utf8");
      for (const [form] of source.matchAll(/<form\b[^>]*\brole="search"[^>]*>/g)) {
        const classes = form.match(/\bclass="([^"]*)"/)?.[1].split(/\s+/);
        expect.soft(classes, file).toContain("ignore-dirty");
      }
    }
  });

  it("renders every kind from one field", () => {
    const source = readFileSync(join(root, component), "utf8");
    expect(source.match(/<input /g)).toHaveLength(1);
    expect(source).toContain('eq .Kind "icon"');
    expect(source).toContain('eq .Kind "plain"');
    expect(source).toContain("theme-search-submit");
  });

  it("shows a shortcut as GitHub's hint over the empty field, with Forgejo's own text as the fallback", () => {
    const source = readFileSync(join(root, component), "utf8");
    // The placeholder stays blank so :placeholder-shown tells whether the field is empty; the hint carries the words.
    expect(source).toContain('placeholder="{{if .Shortcut}} {{else}}{{.Placeholder}}{{end}}"');
    expect(source).toContain('"Key" "search.type_shortcut" "Shortcut" $key');
    expect(source).toContain('"Fallback" (HTMLFormat "%s %s" .Placeholder $key)');
    const css = readFileSync(join(root, "components/common/search/search.css"), "utf-8");
    expect(css).toContain(".theme-search-field:not(:has(> input:placeholder-shown)) > .theme-search-hint {");
  });
});
