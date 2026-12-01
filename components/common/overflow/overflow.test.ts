import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const script = readFileSync(new URL("./overflow.js", import.meta.url), "utf8");

/** Just enough of a DOM node for the script: children, moving between parents and a fixed width. */
class Node {
  children: Node[] = [];
  parentElement: Node | null = null;
  hidden = false;
  open = false;
  clientWidth = 0;
  name: string;
  width: number;
  constructor(name: string, width = 0) {
    this.name = name;
    this.width = width;
  }
  getBoundingClientRect() {
    return { width: this.hidden ? 0 : this.width };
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
  querySelector(selector: string): Node | null {
    if (selector === ":scope > .theme-overflow") return this.children.find(child => child.name === "more") ?? null;
    if (selector === ".theme-overflow-items") return this.children.find(child => child.name === "holder") ?? null;
    return null;
  }
}

/** A filter row in a parent of the given width, optionally followed by siblings such as the density toggle. */
function fixture(available: number, siblings: Node[] = []) {
  const parent = new Node("parent");
  parent.clientWidth = available;
  const row = new Node("row");
  parent.append(row);
  for (const sibling of siblings) parent.append(sibling);
  // Author, Label, Milestone, Project, Assignee, Type and Sort, each 80px wide, 4px apart; the "⋯" button is 32px.
  const items = ["author", "label", "milestone", "project", "assignee", "type", "sort"].map(name => new Node(name, 80));
  for (const item of items) row.append(item);
  const more = new Node("more", 32);
  more.hidden = true;
  const holder = new Node("holder");
  more.append(holder);
  row.append(more);
  let resize = () => {};
  const document = {
    querySelectorAll: () => [row],
    fonts: { ready: { then: () => undefined } },
  };
  class ResizeObserver {
    constructor(callback: () => void) {
      resize = callback;
    }
    observe(target: Node) {
      expect(target).toBe(parent);
    }
  }
  runInNewContext(script, { document, ResizeObserver, getComputedStyle: () => ({ columnGap: "4px" }) });
  const names = (node: Node) => node.children.filter(child => child !== more).map(child => child.name);
  return { parent, row, more, holder, resize: () => resize(), shown: () => names(row), moved: () => names(holder) };
}

describe("overflow menu", () => {
  it("keeps every item in the row and hides the menu while they all fit", () => {
    const f = fixture(7 * 80 + 6 * 4);
    f.resize();
    expect(f.shown()).toEqual(["author", "label", "milestone", "project", "assignee", "type", "sort"]);
    expect(f.more.hidden).toBe(true);
  });

  it("moves the items that do not fit, from the end, behind the menu, in their order", () => {
    const f = fixture(400);
    f.resize();
    // 4 × 80 + 3 × 4 + 4 + 32 = 368 fits in 400; a fifth item would not.
    expect(f.shown()).toEqual(["author", "label", "milestone", "project"]);
    expect(f.moved()).toEqual(["assignee", "type", "sort"]);
    expect(f.more.hidden).toBe(false);
  });

  it("brings the items back as the row widens and closes the emptied menu", () => {
    const f = fixture(150);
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
    const f = fixture(7 * 80 + 6 * 4 + 4 + 65, [new Node("density", 65), new Node("script", 0)]);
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
    const f = fixture(0);
    f.resize();
    expect(f.shown()).toHaveLength(7);
  });
});
