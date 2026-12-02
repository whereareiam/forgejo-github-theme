import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const script = readFileSync(new URL("./overflow.js", import.meta.url), "utf8");

/**
 * Just enough of a DOM node for the script: children, moving between parents and a box from a one-row flex layout.
 * A node lays its children out in a row with its gap; a group draws a divider before its children unless it is the
 * first group with children, and has no box while it is empty. The row starts at a fixed x, as a row aligned to the
 * end does; the boxes of the items inside the menu are never read for the row.
 */
class Node {
  readonly nodeType = 1;
  children: Node[] = [];
  parentElement: Node | null = null;
  hidden = false;
  open = false;
  clientWidth = 0;
  gap = 0;
  padding = 0;
  divider = 0;
  x: number | null = null;
  item = false;
  row = false;
  attribute: string | null = null;
  name: string;
  width: number;
  constructor(name: string, width = 0) {
    this.name = name;
    this.width = width;
  }
  private visible(): Node[] {
    return this.children.filter(child => child.size() > 0);
  }
  private lead(): number {
    if (!this.divider || !this.parentElement) return 0;
    const groups = this.parentElement.children.filter(child => child.divider && child.children.length);
    return groups[0] === this ? 0 : this.divider;
  }
  size(): number {
    if (this.hidden) return 0;
    if (this.divider && !this.children.length) return 0;
    if (!this.children.length || this.name === "more") return this.width;
    const content = this.visible().reduce((sum, child, index) => sum + child.size() + (index ? this.gap : 0), 0);
    return this.lead() + content;
  }
  left(): number {
    if (this.x !== null || !this.parentElement) return this.x ?? 0;
    const parent = this.parentElement;
    let offset = parent.left() + parent.lead();
    for (const sibling of parent.visible()) {
      if (sibling === this) break;
      offset += sibling.size() + parent.gap;
    }
    return offset;
  }
  getBoundingClientRect() {
    const width = this.size();
    const left = this.left();
    return { width, left, right: left + width };
  }
  getAttribute(name: string) {
    return name === "data-theme-overflow" ? this.attribute : null;
  }
  matches(selector: string) {
    return selector === "[data-theme-overflow]" && this.row;
  }
  detach() {
    if (this.parentElement) this.parentElement.children.splice(this.parentElement.children.indexOf(this), 1);
  }
  insertBefore(node: Node, before: Node) {
    node.detach();
    node.parentElement = this;
    this.children.splice(this.children.indexOf(before), 0, node);
  }
  prepend(node: Node) {
    node.detach();
    node.parentElement = this;
    this.children.unshift(node);
  }
  append(node: Node) {
    node.detach();
    node.parentElement = this;
    this.children.push(node);
  }
  descendants(): Node[] {
    return this.children.flatMap(child => [child, ...child.descendants()]);
  }
  querySelector(selector: string): Node | null {
    if (selector === ":scope > .theme-overflow") return this.children.find(child => child.name === "more") ?? null;
    if (selector === ".theme-overflow-items") return this.descendants().find(child => child.name === "holder") ?? null;
    return null;
  }
  querySelectorAll(selector: string): Node[] {
    if (selector === "[data-theme-overflow]") return this.descendants().filter(node => node.row);
    expect(selector).toBe(".markdown-toolbar-button");
    return this.descendants().filter(node => node.item);
  }
}

/** Loads the script over the given rows and returns the layout their ResizeObservers run, and Forgejo adding nodes. */
function run(rows: Node[]) {
  const resizes: (() => void)[] = [];
  let mutate: (records: { addedNodes: unknown[] }[]) => void = () => {};
  const document = {
    documentElement: {},
    querySelectorAll: () => rows,
    fonts: { ready: { then: () => undefined } },
  };
  class ResizeObserver {
    callback: () => void;
    constructor(callback: () => void) {
      this.callback = callback;
    }
    observe(target: Node) {
      expect(target.row).toBe(false);
      resizes.push(this.callback);
    }
  }
  class MutationObserver {
    constructor(callback: typeof mutate) {
      mutate = callback;
    }
    observe(target: unknown, options: unknown) {
      expect(target).toBe(document.documentElement);
      expect(options).toEqual({ childList: true, subtree: true });
    }
  }
  const getComputedStyle = (node: Node) => ({
    columnGap: `${node.gap}px`,
    paddingLeft: `${node.padding}px`,
    paddingRight: `${node.padding}px`,
  });
  runInNewContext(script, { document, ResizeObserver, MutationObserver, getComputedStyle });
  return {
    resize: () => resizes.forEach(callback => callback()),
    add: (...nodes: unknown[]) => mutate([{ addedNodes: nodes }]),
    observed: () => resizes.length,
  };
}

/** The "⋯" menu at the end of a row: 32px, hidden until something moves into it. */
function menu(row: Node) {
  const more = new Node("more", 32);
  more.hidden = true;
  const holder = new Node("holder");
  more.append(holder);
  row.append(more);
  return { more, holder };
}

/** A filter row in a parent of the given width, optionally followed by siblings such as the density toggle. */
function filters(available: number, siblings: Node[] = []) {
  const parent = new Node("parent");
  parent.clientWidth = available;
  const row = new Node("row");
  row.row = true;
  row.gap = 4;
  row.x = 0;
  parent.append(row);
  for (const sibling of siblings) parent.append(sibling);
  // Author, Label, Milestone, Project, Assignee, Type and Sort, each 80px wide, 4px apart; the "⋯" button is 32px.
  for (const name of ["author", "label", "milestone", "project", "assignee", "type", "sort"])
    row.append(new Node(name, 80));
  const { more, holder } = menu(row);
  const { resize } = run([row]);
  const names = (node: Node) => node.children.filter(child => child !== more).map(child => child.name);
  return { parent, row, more, holder, resize, shown: () => names(row), moved: () => names(holder) };
}

/**
 * The markdown editor's header: the 153px tabs, 8px from the buttons' row, which is aligned to the header's end, in a
 * header padded 4px. The five groups hold 3, 3, 5, 3 and 1 buttons of 32px, with a 17px divider before each group
 * but the first.
 */
function editor(width: number) {
  const header = new Node("header");
  header.clientWidth = width;
  header.gap = 8;
  header.padding = 4;
  header.append(new Node("tabs", 153));
  const row = new Node("row");
  row.row = true;
  row.attribute = ".markdown-toolbar-button";
  row.x = 600;
  header.append(row);
  const groups = [
    ["heading", "bold", "italic"],
    ["quote", "code", "link"],
    ["bullets", "numbers", "tasks", "unindent", "indent"],
    ["table", "mention", "reference"],
    ["monospace"],
  ].map((names, index) => {
    const group = new Node(`group${index}`);
    group.divider = 17;
    for (const name of names) {
      const button = new Node(name, 32);
      button.item = true;
      group.append(button);
    }
    row.append(group);
    return group;
  });
  const { more, holder } = menu(row);
  const names = (node: Node) =>
    node
      .descendants()
      .filter(child => child.item)
      .map(child => child.name);
  return {
    header,
    row,
    groups,
    more,
    moved: () => names(holder),
    shown: () => names(row).filter(name => !names(holder).includes(name)),
    layout: () => groups.map(group => group.children.map(button => button.name)),
  };
}

// All 15 buttons need 15 × 32 + 4 × 17 = 548px; the header adds the tabs, their gap and its padding.
const header = (row: number) => row + 153 + 8 + 2 * 4;

describe("overflow menu", () => {
  it("keeps every item in the row and hides the menu while they all fit", () => {
    const f = filters(7 * 80 + 6 * 4);
    f.resize();
    expect(f.shown()).toEqual(["author", "label", "milestone", "project", "assignee", "type", "sort"]);
    expect(f.more.hidden).toBe(true);
  });

  it("moves the items that do not fit, from the end, behind the menu, in their order", () => {
    const f = filters(400);
    f.resize();
    // 4 × 80 + 3 × 4 + 4 + 32 = 368 fits in 400; a fifth item would not.
    expect(f.shown()).toEqual(["author", "label", "milestone", "project"]);
    expect(f.moved()).toEqual(["assignee", "type", "sort"]);
    expect(f.more.hidden).toBe(false);
  });

  it("brings the items back as the row widens and closes the emptied menu", () => {
    const f = filters(150);
    f.resize();
    expect(f.shown()).toEqual(["author"]);
    f.parent.clientWidth = 300;
    f.resize();
    expect(f.shown()).toEqual(["author", "label", "milestone"]);
    expect(f.moved()).toEqual(["project", "assignee", "type", "sort"]);
    f.more.open = true;
    f.parent.clientWidth = 1000;
    f.resize();
    expect(f.shown()).toEqual(["author", "label", "milestone", "project", "assignee", "type", "sort"]);
    expect(f.more.hidden).toBe(true);
    expect(f.more.open).toBe(false);
  });

  it("leaves the room its parent's other children take, such as the density toggle, and ignores unrendered ones", () => {
    // The toggle is 65px and 4px from the row; its inline script has no box.
    const f = filters(7 * 80 + 6 * 4 + 4 + 65, [new Node("density", 65), new Node("script", 0)]);
    f.resize();
    expect(f.shown()).toEqual(["author", "label", "milestone", "project", "assignee", "type", "sort"]);
    expect(f.more.hidden).toBe(true);
    f.parent.clientWidth = 400 + 4 + 65;
    f.resize();
    // The same 400px as without the toggle: 4 × 80 + 3 × 4 + 4 + 32 = 368 fits; a fifth item would not.
    expect(f.shown()).toEqual(["author", "label", "milestone", "project"]);
    expect(f.moved()).toEqual(["assignee", "type", "sort"]);
  });

  it("leaves the row alone while it has no width, before it is laid out", () => {
    const f = filters(0);
    f.resize();
    expect(f.shown()).toHaveLength(7);
  });
});

describe("overflow menu of the editor's buttons", () => {
  it("keeps every button in its group while they all fit", () => {
    const f = editor(header(548));
    run([f.row]).resize();
    expect(f.moved()).toEqual([]);
    expect(f.more.hidden).toBe(true);
  });

  it("moves single buttons out of their groups, from the end, counting the dividers between the groups", () => {
    // A 640px review dialog leaves the row 436px: heading to indent take 11 × 32 + 2 × 17 = 386px and the "⋯" button
    // 32px more; the table button and its divider would need 49px.
    const f = editor(header(436));
    run([f.row]).resize();
    expect(f.shown()).toEqual([
      "heading",
      "bold",
      "italic",
      "quote",
      "code",
      "link",
      "bullets",
      "numbers",
      "tasks",
      "unindent",
      "indent",
    ]);
    expect(f.moved()).toEqual(["table", "mention", "reference", "monospace"]);
    expect(f.more.hidden).toBe(false);
    // The emptied groups stay in the row for their buttons.
    expect(f.groups[3].children).toEqual([]);
    expect(f.groups[3].parentElement).toBe(f.row);
  });

  it("returns each button to its own group, in its order, as the row widens", () => {
    const f = editor(header(120));
    const { resize } = run([f.row]);
    resize();
    // 2 × 32 + 32 = 96 fits in 120; italic would need 128.
    expect(f.shown()).toEqual(["heading", "bold"]);
    f.header.clientWidth = header(548);
    resize();
    expect(f.moved()).toEqual([]);
    expect(f.layout()).toEqual([
      ["heading", "bold", "italic"],
      ["quote", "code", "link"],
      ["bullets", "numbers", "tasks", "unindent", "indent"],
      ["table", "mention", "reference"],
      ["monospace"],
    ]);
    expect(f.more.hidden).toBe(true);
  });

  it("keeps the buttons where they are while the preview hides them", () => {
    const f = editor(header(436));
    const { resize } = run([f.row]);
    resize();
    for (const button of f.row.querySelectorAll(".markdown-toolbar-button")) button.hidden = true;
    f.header.clientWidth = header(548);
    resize();
    expect(f.moved()).toEqual(["table", "mention", "reference", "monospace"]);
  });

  it("lays out a row that Forgejo adds later, such as the editor of a comment being edited, once", () => {
    const f = editor(header(436));
    const page = run([]);
    expect(page.observed()).toBe(0);
    // A text node, then the comment's form holding the editor, then the same form again.
    const form = new Node("form");
    form.append(f.header);
    page.add({ nodeType: 3 }, form);
    page.add(form);
    expect(page.observed()).toBe(1);
    page.resize();
    expect(f.moved()).toEqual(["table", "mention", "reference", "monospace"]);
  });
});
