import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const script = readFileSync(new URL("../public/assets/js/pull-review.js", import.meta.url), "utf8");

function fixture(label: string, tone = "attention") {
  const button = { textContent: label };
  const item = (text: string) => {
    const attributes = new Set<string>();
    return {
      text,
      attributes,
      querySelector: () => ({ textContent: `\n  ${text}\n  ` }),
      toggleAttribute: (name: string, value: boolean) => (value ? attributes.add(name) : attributes.delete(name)),
    };
  };
  const items = [item("Create merge commit"), item("Create squash commit")];
  const form = {
    querySelector: () => button,
    querySelectorAll: (selector: string) => (selector === ".merge-button .menu > .item" ? items : []),
  };
  const actions = { dataset: {} as Record<string, string>, querySelector: () => form };
  const overview = { dataset: { mergeTone: tone }, querySelector: () => actions };
  let sync = () => {};
  runInNewContext(script, {
    document: {
      querySelector: (selector: string) => (selector === ".github-pull-overview" ? overview : null),
      querySelectorAll: () => [],
    },
    window: {
      config: {
        pageData: {
          pullRequestMergeForm: {
            textAutoMergeButtonWhenSucceed: "(When checks succeed)",
            mergeStyles: [{ textDoMerge: "Create merge commit" }, { textDoMerge: "Create squash commit" }],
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
  const variant = () => actions.dataset.mergeButton;
  const selected = () =>
    items.filter(entry => entry.attributes.has("data-merge-style-selected")).map(entry => entry.text);
  return { variant, selected, relabel };
}

describe("pull request merge button", () => {
  it("is primary only while the pull request is ready to merge", () => {
    expect(fixture("\n  Create merge commit\n  ", "success").variant()).toBe("primary");
    for (const tone of ["attention", "danger", "neutral"])
      expect(fixture("Create merge commit", tone).variant()).toBe("default");
  });

  it("is a default button while it schedules the merge for when checks succeed, as GitHub's Enable auto-merge", () => {
    const f = fixture("Create merge commit");
    f.relabel("\n  Create squash commit\n  (When checks succeed)\n");
    expect(f.variant()).toBe("default");
    expect(fixture("Create merge commit (When checks succeed)", "success").variant()).toBe("default");
  });

  it("marks the merge style the button runs in the caret's menu, also when it schedules the merge", () => {
    const f = fixture("Create merge commit");
    expect(f.selected()).toEqual(["Create merge commit"]);
    f.relabel("Create squash commit (When checks succeed)");
    expect(f.selected()).toEqual(["Create squash commit"]);
    f.relabel("");
    expect(f.selected()).toEqual([]);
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
