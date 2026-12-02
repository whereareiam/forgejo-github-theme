import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const script = readFileSync(new URL("../public/assets/js/issue-list-filters.js", import.meta.url), "utf8");

type Choice = { offsetParent: unknown; classList: Set<string> & { contains: (name: string) => boolean } };

function choice(visible: boolean, selected = false): Choice {
  const classes = new Set<string>(selected ? ["selected"] : []) as Choice["classList"];
  classes.contains = (name: string) => classes.has(name);
  return { offsetParent: visible ? {} : null, classList: classes };
}

function fixture(started: boolean, choices: Choice[] = []) {
  let listener: (event: { target: unknown }) => void = () => {};
  const menu = { querySelectorAll: () => choices };
  const dropdown = { started, querySelector: () => menu };
  const field = { closest: (selector: string) => (selector.includes(".ui.dropdown") ? dropdown : null) };
  const elsewhere = { closest: () => null };
  const calls = vi.fn();
  const jQuery = (element: { started: boolean }) => ({
    data: (key: string) => (key === "module-dropdown" && element.started ? {} : undefined),
    dropdown: calls,
  });
  const document = { addEventListener: (_: string, l: typeof listener) => (listener = l) };
  const requestAnimationFrame = (callback: () => void) => callback();
  runInNewContext(script, { document, window: { jQuery }, requestAnimationFrame });
  return { focus: (target: unknown) => listener({ target }), field, elsewhere, calls };
}

describe("issue list filter menus", () => {
  it("turns off Fomantic's selection on arrow keys when a filter menu takes focus", () => {
    const f = fixture(true);
    f.focus(f.field);
    expect(f.calls).toHaveBeenCalledWith("setting", "selectOnKeydown", false);
  });

  it("opens with the keyboard on the first choice the filter field leaves in, as GitHub's", () => {
    const choices = [choice(false), choice(true), choice(true)];
    fixture(true, choices).focus({
      closest: () => ({ started: true, querySelector: () => ({ querySelectorAll: () => choices }) }),
    });
    expect(choices.map(c => c.classList.has("selected"))).toEqual([false, true, false]);
  });

  it("keeps a choice the keyboard is already on", () => {
    const choices = [choice(true), choice(true, true)];
    const f = fixture(true, choices);
    f.focus(f.field);
    expect(choices.map(c => c.classList.has("selected"))).toEqual([false, true]);
  });

  it("leaves other elements and dropdowns Forgejo has not started alone", () => {
    const f = fixture(false);
    f.focus(f.field);
    f.focus(f.elsewhere);
    expect(f.calls).not.toHaveBeenCalled();
  });
});
