import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const script = readFileSync(new URL("../public/assets/js/pull-review.js", import.meta.url), "utf8");

/** A small stand-in for the DOM parts of Forgejo's merge form that the script reads and writes. */
class Node {
  readonly attributes = new Map<string, string>();
  readonly children: Node[] = [];
  parentElement: Node | null = null;
  textContent = "";
  className = "";
  id = "";
  style = { translate: "" };
  left = 100;
  onClick = () => {};
  readonly name: string;
  constructor(name: string) {
    this.name = name;
  }
  get childNodes(): object[] {
    return [{ nodeType: 3, textContent: this.textContent }, ...this.children];
  }
  append(child: Node) {
    child.parentElement = this;
    this.children.push(child);
  }
  remove() {
    this.parentElement?.children.splice(this.parentElement.children.indexOf(this), 1);
  }
  child(name: string) {
    return this.children.find(node => node.name === name || node.className === name) ?? null;
  }
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
  getAttribute(name: string) {
    return this.attributes.get(name) ?? null;
  }
  removeAttribute(name: string) {
    this.attributes.delete(name);
  }
  hasAttribute(name: string) {
    return this.attributes.has(name);
  }
  toggleAttribute(name: string, value: boolean) {
    if (value) this.attributes.set(name, "");
    else this.attributes.delete(name);
  }
  getBoundingClientRect() {
    return { left: this.left };
  }
  click() {
    this.onClick();
  }
}

function fixture(
  label: string,
  tone = "attention",
  itemTexts = ["Create merge commit", "Create squash commit"],
  clocks = true
) {
  const button = { textContent: label };
  let open = false;
  let focused: Node | null = null;
  const menu = new Node("menu");
  const caret = new Node("caret");
  caret.append(menu);
  const items = itemTexts.map(text => {
    const item = new Node("item");
    const action = new Node("action-text");
    action.textContent = `\n  ${text}\n  `;
    item.append(action);
    action.onClick = () => item.onClick();
    if (clocks) item.append(new Node("auto-merge-small"));
    menu.append(item);
    return item;
  });
  const entries = () => items.flatMap(item => item.children);
  for (const node of [caret, ...items.flatMap(item => item.children)])
    Object.assign(node, { focus: () => (focused = node) });
  caret.onClick = () => {
    open = !open;
    sync();
  };
  const picked: string[] = [];
  for (const [index, item] of items.entries()) {
    item.onClick = () => picked.push(itemTexts[index]);
    const clock = item.child("auto-merge-small");
    if (clock) clock.onClick = () => picked.push(`${itemTexts[index]} (When checks succeed)`);
  }
  let keydown = (_: object) => {};
  const form = {
    querySelector: (selector: string) =>
      selector === ".merge-button .button-text"
        ? button
        : selector === ".merge-button .menu.show"
          ? open
            ? menu
            : null
          : selector === ".merge-button > .ui.dropdown.icon.button"
            ? caret
            : null,
    querySelectorAll: (selector: string) => (selector === ".merge-button .menu > .item" ? items : []),
    addEventListener: (_: string, listener: typeof keydown) => (keydown = listener),
  };
  Object.assign(caret, { querySelector: () => menu });
  Object.assign(menu, {
    classList: { contains: () => open },
    querySelectorAll: () => entries(),
  });
  for (const item of items) {
    Object.assign(item, { querySelector: (selector: string) => item.child(selector.split(".").at(-1)!) });
    const action = item.child("action-text")!;
    Object.assign(action, {
      querySelector: () => action.child("merge-style-description"),
    });
  }
  const phrases: Record<string, string> = {
    merge: "\n  All commits will be added via a merge commit.\n",
    squash: "",
  };
  const template = {
    content: {
      querySelector: (selector: string) => {
        if (selector === "[data-merge-menu-label]") return { textContent: " Select merge method " };
        const name = /data-merge-style="([^"]*)"/.exec(selector)?.[1] ?? "";
        return name in phrases ? { textContent: phrases[name] } : null;
      },
    },
  };
  const actions = {
    dataset: {} as Record<string, string>,
    querySelector: (selector: string) => (selector.includes("phrases") ? template : form),
  };
  const overview = { dataset: { mergeTone: tone }, querySelector: () => actions };
  let sync = () => {};
  runInNewContext(script, {
    document: {
      querySelector: (selector: string) => (selector === ".github-pull-overview" ? overview : null),
      querySelectorAll: () => [],
      createElement: () => new Node("span"),
    },
    window: {
      config: {
        pageData: {
          pullRequestMergeForm: {
            textAutoMergeButtonWhenSucceed: "(When checks succeed)",
            mergeStyles: [
              { name: "merge", textDoMerge: "Create merge commit" },
              { name: "squash", textDoMerge: "Create squash commit" },
            ],
          },
        },
      },
    },
    requestAnimationFrame: (callback: () => void) => callback(),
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
  const selected = () => itemTexts.filter((_, i) => items[i].hasAttribute("data-merge-style-selected"));
  const line = (index: number) => items[index].child("action-text")?.child("merge-style-description")?.textContent;
  const show = (left: number) => {
    menu.left = left;
    open = true;
    sync();
  };
  const press = (key: string, target: Node | null = focused) => {
    let prevented = false;
    keydown({ key, target, preventDefault: () => (prevented = true) });
    return prevented;
  };
  const name = (node: Node | null) => (node === caret ? "caret" : node?.getAttribute("aria-label"));
  return {
    variant,
    selected,
    relabel,
    items,
    sync,
    menu,
    caret,
    entries,
    show,
    line,
    press,
    picked,
    isOpen: () => open,
    focused: () => name(focused),
  };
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

  it("describes each merge style in the caret's menu by its name, once, and not one without a description", () => {
    const f = fixture("Create merge commit");
    const [merge, squash] = f.items;
    expect(f.line(0)).toBe("All commits will be added via a merge commit.");
    expect(merge.hasAttribute("data-merge-style-described")).toBe(true);
    expect(f.line(1)).toBeUndefined();
    expect(squash.hasAttribute("data-merge-style-described")).toBe(false);
    f.sync();
    expect(merge.child("action-text")!.children).toHaveLength(1);
    // An item that only schedules the merge carries Forgejo's suffix, and its style's description all the same.
    const scheduled = fixture("Create merge commit (When checks succeed)", "attention", [
      "Create merge commit (When checks succeed)",
    ]);
    expect(scheduled.line(0)).toBe("All commits will be added via a merge commit.");
    expect(scheduled.selected()).toEqual(["Create merge commit (When checks succeed)"]);
  });

  it("gives the caret and its menu GitHub's roles for a screen reader", () => {
    const f = fixture("Create squash commit (When checks succeed)");
    expect(Object.fromEntries(f.caret.attributes)).toEqual({
      role: "button",
      tabindex: "0",
      "aria-haspopup": "menu",
      "aria-expanded": "false",
      "aria-label": "Select merge method",
    });
    expect(Object.fromEntries(f.menu.attributes)).toEqual({ role: "menu", "aria-label": "Select merge method" });
    expect(f.items.map(item => item.getAttribute("role"))).toEqual(["none", "none"]);
    const [mergeName, mergeClock, squashName, squashClock] = f.entries();
    expect(Object.fromEntries(mergeName.attributes)).toEqual({
      role: "menuitemradio",
      tabindex: "-1",
      "aria-label": "Create merge commit",
      "aria-checked": "false",
      "aria-describedby": mergeName.child("merge-style-description")!.id,
    });
    expect(mergeName.child("merge-style-description")!.id).not.toBe("");
    expect(mergeClock.getAttribute("aria-label")).toBe("Create merge commit (When checks succeed)");
    // The button schedules the squash: its clock is the checked entry, not its name.
    expect([mergeClock, squashName, squashClock].map(entry => entry.getAttribute("aria-checked"))).toEqual([
      "false",
      "false",
      "true",
    ]);
    expect(squashName.hasAttribute("aria-describedby")).toBe(false);
    f.relabel("Create merge commit");
    expect(f.entries().map(entry => entry.getAttribute("aria-checked"))).toEqual(["true", "false", "false", "false"]);
  });

  it("checks the method itself where Forgejo offers only scheduled merges, without clocks", () => {
    const f = fixture(
      "Create squash commit (When checks succeed)",
      "attention",
      ["Create merge commit (When checks succeed)", "Create squash commit (When checks succeed)"],
      false
    );
    expect(f.entries().map(entry => entry.getAttribute("aria-checked"))).toEqual(["false", "true"]);
  });

  it("opens, moves through, picks from and closes the menu with the keyboard", () => {
    const f = fixture("Create squash commit");
    expect(f.press("Enter", f.caret)).toBe(true);
    expect(f.isOpen()).toBe(true);
    expect(f.caret.getAttribute("aria-expanded")).toBe("true");
    // It opens at the chosen method.
    expect(f.focused()).toBe("Create squash commit");
    f.press("ArrowDown");
    expect(f.focused()).toBe("Create squash commit (When checks succeed)");
    f.press("ArrowDown");
    expect(f.focused()).toBe("Create merge commit");
    f.press("ArrowUp");
    expect(f.focused()).toBe("Create squash commit (When checks succeed)");
    f.press("Home");
    expect(f.focused()).toBe("Create merge commit");
    f.press("End");
    expect(f.focused()).toBe("Create squash commit (When checks succeed)");
    f.press("Escape");
    expect(f.isOpen()).toBe(false);
    expect(f.focused()).toBe("caret");
    f.press("ArrowUp", f.caret);
    expect(f.focused()).toBe("Create squash commit (When checks succeed)");
    f.press("Home");
    expect(f.press(" ")).toBe(true);
    expect(f.picked).toEqual(["Create merge commit"]);
    expect(f.isOpen()).toBe(false);
    expect(f.focused()).toBe("caret");
    // Forgejo then runs the picked method; the menu opens at it next time.
    f.relabel("Create merge commit");
    f.press("ArrowDown", f.caret);
    expect(f.focused()).toBe("Create merge commit");
    f.press("ArrowDown");
    f.press("Enter");
    expect(f.picked).toEqual(["Create merge commit", "Create merge commit (When checks succeed)"]);
    // Tab closes the menu and leaves from the caret, to the next control.
    f.press(" ", f.caret);
    expect(f.press("Tab")).toBe(false);
    expect(f.isOpen()).toBe(false);
    expect(f.focused()).toBe("caret");
    // Other keys are the browser's.
    expect(f.press("a", f.caret)).toBe(false);
  });

  it("keeps the open menu on the screen, 16px from its left edge, where the caret is too far left for it", () => {
    const f = fixture("Create merge commit");
    f.show(-46);
    expect(f.menu.style.translate).toBe("62px 0");
    f.show(200);
    expect(f.menu.style.translate).toBe("");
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
