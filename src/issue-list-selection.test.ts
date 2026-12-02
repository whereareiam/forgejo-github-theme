import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const script = readFileSync(new URL("../public/assets/js/issue-list-selection.js", import.meta.url), "utf8");

type Listener = (event: { target: unknown }) => void;

function fixture(phrases: string[]) {
  const listeners: Listener[] = [];
  const checkboxes = phrases.map(() => ({ checked: false, matches: (s: string) => s.includes(".issue-checkbox") }));
  const children = phrases.map((text, index) => ({ hidden: true, textContent: text, count: index + 1 }));
  const classes = () => {
    const set = new Set<string>();
    return { set, toggle: (name: string, on: boolean) => (on ? set.add(name) : set.delete(name)) };
  };
  const states = { classList: classes() };
  const bar = { querySelector: () => states };
  const selection = {
    classList: classes(),
    children,
    closest: () => bar,
    querySelector: (selector: string) => children.find(child => selector === `[data-count="${child.count}"]`) ?? null,
  };
  const document = {
    querySelector: () => selection,
    querySelectorAll: () => checkboxes.filter(checkbox => checkbox.checked),
    addEventListener: (_: string, listener: Listener) => listeners.push(listener),
  };
  runInNewContext(script, { document });
  const tick = (...indexes: number[]) => {
    checkboxes.forEach((checkbox, index) => (checkbox.checked = indexes.includes(index)));
    for (const listener of listeners) listener({ target: checkboxes[0] });
  };
  return { tick, selection, states, children };
}

describe("issue list selection count", () => {
  it("shows the phrase for the number of ticked rows in place of Open and Closed", () => {
    const f = fixture(["1 selected", "2 selected", "3 selected"]);
    f.tick(0, 2);
    expect(f.selection.classList.set.has("tw-hidden")).toBe(false);
    expect(f.children.map(child => child.hidden)).toEqual([true, false, true]);
    expect(f.states.classList.set.has("tw-hidden")).toBe(true);
    f.tick(1);
    expect(f.children.map(child => child.hidden)).toEqual([false, true, true]);
  });

  it("keeps Open and Closed without the wording add-on, whose phrases are empty", () => {
    const f = fixture(["", ""]);
    f.tick(0);
    expect(f.selection.classList.set.has("tw-hidden")).toBe(true);
    expect(f.states.classList.set.has("tw-hidden")).toBe(false);
  });
});
