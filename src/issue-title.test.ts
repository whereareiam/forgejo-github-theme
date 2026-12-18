import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const script = readFileSync(new URL("../public/assets/js/issue-title.js", import.meta.url), "utf8");

function editor() {
  const input = new EventTarget();
  const save = vi.fn();
  input.addEventListener("ce-quick-submit", save);
  const document = { querySelector: (selector: string) => (selector === "#issue-title-editor input" ? input : null) };
  runInNewContext(script, { document, CustomEvent });
  const press = (keys: Record<string, unknown>) =>
    input.dispatchEvent(Object.assign(new Event("keydown", { cancelable: true }), { key: "Enter" }, keys));
  return { press, save };
}

describe("issue and pull request titles", () => {
  it("uses Forgejo's quick submit once for plain Enter", () => {
    const { press, save } = editor();
    expect(press({})).toBe(false);
    expect(save).toHaveBeenCalledOnce();
  });

  it("leaves shortcuts, repeated key presses and input composition alone", () => {
    const { press, save } = editor();
    for (const keys of [
      { ctrlKey: true },
      { metaKey: true },
      { altKey: true },
      { shiftKey: true },
      { repeat: true },
      { isComposing: true },
      { key: "Escape" },
    ]) {
      expect(press(keys)).toBe(true);
    }
    expect(save).not.toHaveBeenCalled();
  });
});
