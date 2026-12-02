import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const template = readFileSync(new URL("./heatmap.tmpl", import.meta.url), "utf8");
const script = template.slice(template.indexOf("<script>") + "<script>".length, template.indexOf("</script>"));

/** Runs the inline script with the root element's --custom-home-heatmap and reports whether the graph went live. */
function run(value: string): boolean {
  const content = { graph: true };
  let placed: unknown = null;
  const graph = { content, replaceWith: (node: unknown) => (placed = node) };
  const root = {};
  const getComputedStyle = (element: unknown) => {
    expect(element).toBe(root);
    return { getPropertyValue: (name: string) => (name === "--custom-home-heatmap" ? value : "") };
  };
  runInNewContext(script, {
    document: { documentElement: root, currentScript: { previousElementSibling: graph } },
    getComputedStyle,
  });
  if (placed !== null) expect(placed).toBe(content);
  return placed !== null;
}

describe("home contribution heatmap", () => {
  it("keeps Forgejo's heatmap inert in a template right before the script", () => {
    expect(template).toContain('<template data-theme-home-heatmap>{{template "user/heatmap" .}}</template>\n<script>');
    // Inline and parser-blocking: it must run before Forgejo's index.js mounts #user-heatmap, and costs no request.
    expect(template).not.toMatch(/<script[^>]*\bsrc=/);
    expect(template).not.toMatch(/<script[^>]*\b(defer|async)\b/);
  });

  it("stays off while the switch is unset or anything but 1", () => {
    for (const value of ["", " 0", "none", " 2", "true"]) expect(run(value), JSON.stringify(value)).toBe(false);
  });

  it("puts the graph in the page while the switch is 1", () => {
    expect(run(" 1")).toBe(true);
    expect(run("1")).toBe(true);
  });
});
