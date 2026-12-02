import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const script = readFileSync(new URL("../public/assets/js/issue-list-filters.js", import.meta.url), "utf8");

function fixture(started: boolean) {
  let listener: (event: { target: unknown }) => void = () => {};
  const dropdown = { started };
  const field = { closest: (selector: string) => (selector.includes(".ui.dropdown") ? dropdown : null) };
  const elsewhere = { closest: () => null };
  const calls = vi.fn();
  const jQuery = (element: { started: boolean }) => ({
    data: (key: string) => (key === "module-dropdown" && element.started ? {} : undefined),
    dropdown: calls,
  });
  const document = { addEventListener: (_: string, l: typeof listener) => (listener = l) };
  runInNewContext(script, { document, window: { jQuery } });
  return { focus: (target: unknown) => listener({ target }), field, elsewhere, calls };
}

describe("issue list filter menus", () => {
  it("turns off Fomantic's selection on arrow keys when a filter menu takes focus", () => {
    const f = fixture(true);
    f.focus(f.field);
    expect(f.calls).toHaveBeenCalledWith("setting", "selectOnKeydown", false);
  });

  it("leaves other elements and dropdowns Forgejo has not started alone", () => {
    const f = fixture(false);
    f.focus(f.field);
    f.focus(f.elsewhere);
    expect(f.calls).not.toHaveBeenCalled();
  });
});
