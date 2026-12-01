import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const script = readFileSync(new URL("../public/assets/js/pull-review.js", import.meta.url), "utf8");

function fixture(label: string) {
  const button = { textContent: label };
  const classes = new Set<string>();
  const form = { querySelector: () => button };
  const actions = {
    querySelector: () => form,
    classList: { toggle: (name: string, value: boolean) => (value ? classes.add(name) : classes.delete(name)) },
  };
  let sync = () => {};
  runInNewContext(script, {
    document: {
      querySelector: (selector: string) => (selector === ".github-pull-overview-actions" ? actions : null),
      querySelectorAll: () => [],
    },
    window: {
      config: {
        pageData: {
          pullRequestMergeForm: {
            textAutoMergeButtonWhenSucceed: "(When checks succeed)",
            mergeStyles: [{ textDoMerge: "Create merge commit" }, { textDoMerge: "Squash and merge" }],
          },
        },
      },
    },
    MutationObserver: class {
      constructor(callback: () => void) {
        sync = callback;
      }
      observe() {}
    },
  });
  const relabel = (text: string) => {
    button.textContent = text;
    sync();
  };
  return { classes, relabel };
}

describe("pull request merge button", () => {
  it("marks a merge scheduled for when checks succeed, by Forgejo's auto-merge label", () => {
    const f = fixture("\n  Create merge commit\n  ");
    expect(f.classes.has("merge-scheduled")).toBe(false);
    f.relabel("\n  Squash and merge\n  (When checks succeed)\n");
    expect(f.classes.has("merge-scheduled")).toBe(true);
    f.relabel("Squash and merge");
    expect(f.classes.has("merge-scheduled")).toBe(false);
  });

  it("does not mistake a merge style missing from the page data for a scheduled merge", () => {
    expect(fixture("Rebase and merge").classes.has("merge-scheduled")).toBe(false);
  });
});

describe("pull request overview's next step", () => {
  it("opens the folded details around the command line instructions and scrolls to them", () => {
    let click: (event: { preventDefault: () => void }) => void = () => {};
    const link = {
      getAttribute: () => "#pull-merge-instructions",
      addEventListener: (_: string, listener: typeof click) => (click = listener),
    };
    const overview = { open: false, parentElement: null };
    const instructions = {
      open: false,
      parentElement: { closest: () => overview },
      closest: () => instructions,
      scrolled: false,
      scrollIntoView() {
        this.scrolled = true;
      },
      querySelector: () => null,
    };
    runInNewContext(script, {
      document: {
        querySelectorAll: () => [link],
        querySelector: (selector: string) => (selector === "#pull-merge-instructions" ? instructions : null),
      },
      window: {},
    });
    let prevented = false;
    click({ preventDefault: () => (prevented = true) });
    expect(prevented).toBe(true);
    expect(instructions.open).toBe(true);
    expect(overview.open).toBe(true);
    expect(instructions.scrolled).toBe(true);
  });
});

describe("pull request overview's segments", () => {
  it("close on Escape and on a click outside them, and give the focus back to the open one", () => {
    const listeners: Record<string, (event: object) => void> = {};
    const summary = {
      focused: false,
      focus() {
        this.focused = true;
      },
    };
    const open = { open: true, querySelector: () => summary };
    const segments = {
      contains: (node: unknown) => node === "inside",
      querySelectorAll: () => (open.open ? [open] : []),
      querySelector: () => (open.open ? open : null),
    };
    const document = {
      activeElement: "inside",
      querySelectorAll: () => [],
      querySelector: (selector: string) => (selector === ".github-pull-overview-segments" ? segments : null),
      addEventListener: (type: string, listener: (event: object) => void) => (listeners[type] = listener),
    };
    runInNewContext(script, { document, window: {} });
    listeners.click({ target: "inside" });
    expect(open.open).toBe(true);
    listeners.keydown({ key: "Escape" });
    expect(open.open).toBe(false);
    expect(summary.focused).toBe(true);
    open.open = true;
    listeners.click({ target: "outside" });
    expect(open.open).toBe(false);
  });
});
