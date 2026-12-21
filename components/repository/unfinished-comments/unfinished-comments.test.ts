import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const script = read("./unfinished-comments.js");
const assets = read("../../../templates/base/component_assets.tmpl");
const readme = read("../../../README.md");

const title = "#9 - Add a dark mode toggle - acme/webapp";
const marked = `✏️ Comment - ${title}`;

type Field = {
  value: string;
  defaultValue: string;
  /** The saved text beside the field's edit box, for an edit of an existing comment. */
  saved?: string;
  hidden?: boolean;
};

/** Runs the script on a page with the given switch value, page and comment editors; returns the page's controls. */
function run({ switchValue = "1", page = true, fields = [] as Field[] } = {}) {
  const listeners = new Map<string, () => void>();
  const textareas = fields.map(field => ({
    get value() {
      return field.value;
    },
    defaultValue: field.defaultValue,
    closest(selector: string) {
      if (selector === ".tw-hidden") return field.hidden ? {} : null;
      if (selector === ".edit-content-zone" && field.saved !== undefined)
        return {
          parentElement: {
            querySelector: (query: string) => (query === ":scope > .raw-content" ? { textContent: field.saved } : null),
          },
        };
      return null;
    },
  }));
  const document = {
    title,
    visibilityState: "visible",
    currentScript: { dataset: { label: "Comment" } },
    documentElement: {},
    querySelector: (selector: string) =>
      selector === ".page-content.issue, .page-content.compare.pull" && page ? {} : null,
    querySelectorAll: (selector: string) => (selector === "textarea.markdown-text-editor" ? textareas : []),
    addEventListener: (name: string, listener: () => void) => listeners.set(name, listener),
  };
  const getComputedStyle = () => ({
    getPropertyValue: (name: string) => (name === "--custom-unfinished-comments" ? switchValue : ""),
  });
  runInNewContext(script, { document, getComputedStyle });
  const show = (state: "hidden" | "visible") => {
    document.visibilityState = state;
    listeners.get("visibilitychange")?.();
    return document.title;
  };
  return { document, listeners, show };
}

describe("unfinished comments", () => {
  it("does nothing more than read the switch while it is 0 or unset", () => {
    for (const switchValue of ["", "0", " 0", "none"]) {
      const page = run({ switchValue, fields: [{ value: "draft", defaultValue: "" }] });
      expect(page.listeners.size, switchValue).toBe(0);
    }
  });

  it("stays off on pages other than an issue, a pull request or a new pull request", () => {
    const page = run({ page: false, fields: [{ value: "draft", defaultValue: "" }] });
    expect(page.listeners.size).toBe(0);
  });

  it("marks a hidden tab with an unsent new comment and restores the title when it is shown", () => {
    const page = run({ switchValue: " 1", fields: [{ value: "half a thought", defaultValue: "" }] });
    expect(page.show("hidden")).toBe(marked);
    expect(page.show("visible")).toBe(title);
  });

  it("leaves the title alone while every editor still holds the text it started with", () => {
    const page = run({
      fields: [
        { value: "", defaultValue: "" },
        { value: "Issue template\n", defaultValue: "Issue template\n" },
      ],
    });
    expect(page.show("hidden")).toBe(title);
  });

  it("compares an open edit with the comment's saved text, so an unchanged edit is not a draft", () => {
    const unchanged = run({ fields: [{ value: "Saved text", defaultValue: "", saved: "Saved text" }] });
    expect(unchanged.show("hidden")).toBe(title);
    const changed = run({ fields: [{ value: "Saved text, edited", defaultValue: "", saved: "Saved text" }] });
    expect(changed.show("hidden")).toBe(marked);
  });

  it("ignores an editor in a hidden part of the page, such as a closed edit box", () => {
    const page = run({ fields: [{ value: "old edit", defaultValue: "", saved: "saved", hidden: true }] });
    expect(page.show("hidden")).toBe(title);
  });

  it("never stacks the mark and drops it once the draft is gone", () => {
    const field = { value: "draft", defaultValue: "" };
    const page = run({ fields: [field] });
    page.show("hidden");
    expect(page.show("hidden")).toBe(marked);
    field.value = "";
    expect(page.show("hidden")).toBe(title);
  });
});

describe("unfinished comments wiring", () => {
  it("loads on every page with Forgejo's own word for a comment", () => {
    expect(assets).toContain(
      '<script src="{{AssetUrlPrefix}}/js/components/repository/unfinished-comments/unfinished-comments.js" ' +
        'data-label="{{ctx.Locale.Tr "repo.issues.create_comment"}}" defer></script>'
    );
  });

  it("is documented with the other optional features", () => {
    expect(readme).toContain("--custom-unfinished-comments: 1;");
  });
});
