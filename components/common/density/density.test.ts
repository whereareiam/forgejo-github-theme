import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const template = readFileSync(new URL("./density.tmpl", import.meta.url), "utf8");
const script = template.slice(template.indexOf("<script>") + "<script>".length, template.indexOf("</script>"));

/** The toggle's two buttons and the root element, as much of them as the inline script touches. */
function page(storage: { getItem(key: string): string | null; setItem(key: string, value: string): void }) {
  const buttons = ["comfortable", "compact"].map(value => {
    const attributes = new Map<string, string>();
    return { value, attributes, setAttribute: (name: string, text: string) => attributes.set(name, text) };
  });
  let click: (event: { target: unknown }) => void = () => {};
  const toggle = {
    dataset: { themeDensity: "theme_list_density" },
    querySelectorAll: () => buttons,
    contains: (node: unknown) => buttons.includes(node as (typeof buttons)[number]),
    addEventListener: (name: string, listener: typeof click) => {
      expect(name).toBe("click");
      click = listener;
    },
  };
  const root = { dataset: {} as Record<string, string> };
  const document = { documentElement: root, currentScript: { previousElementSibling: toggle } };
  runInNewContext(script, { document, localStorage: storage });
  const press = (index: number) => click({ target: { closest: () => buttons[index] } });
  const pressed = () => buttons.map(button => button.attributes.get("aria-pressed"));
  return { root, press, pressed };
}

function memory(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

describe("display density toggle", () => {
  it("starts comfortable with nothing stored", () => {
    const { root, pressed } = page(memory());
    expect(root.dataset.themeListDensity).toBe("comfortable");
    expect(pressed()).toEqual(["true", "false"]);
  });

  it("applies the stored choice before the list below it is parsed", () => {
    const { root, pressed } = page(memory({ theme_list_density: "compact" }));
    expect(root.dataset.themeListDensity).toBe("compact");
    expect(pressed()).toEqual(["false", "true"]);
  });

  it("ignores a value it does not know", () => {
    expect(page(memory({ theme_list_density: "dense" })).root.dataset.themeListDensity).toBe("comfortable");
  });

  it("switches the page and stores the choice for every list in this browser", () => {
    const storage = memory();
    const { root, press, pressed } = page(storage);
    press(1);
    expect(root.dataset.themeListDensity).toBe("compact");
    expect(pressed()).toEqual(["false", "true"]);
    expect(storage.values.get("theme_list_density")).toBe("compact");
    press(0);
    expect(root.dataset.themeListDensity).toBe("comfortable");
    expect(storage.values.get("theme_list_density")).toBe("comfortable");
  });

  it("still switches the page when browser storage is unavailable", () => {
    const blocked = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("SecurityError");
      },
    };
    const { root, press } = page(blocked);
    expect(root.dataset.themeListDensity).toBe("comfortable");
    press(1);
    expect(root.dataset.themeListDensity).toBe("compact");
  });

  it("names the list and both buttons, in GitHub's words where Forgejo has none", () => {
    expect(template).toContain('"Key" "issues.density.pulls" "Fallback" "Pull requests display density"');
    expect(template).toContain('"Key" "issues.density.issues" "Fallback" "Issues display density"');
    for (const [value, icon, key, text] of [
      ["comfortable", "octicon-rows", "issues.density.comfortable", "Comfortable display density"],
      ["compact", "octicon-three-bars", "issues.density.compact", "Compact display density"],
    ]) {
      const button = template.slice(template.indexOf(`value="${value}"`));
      expect(button).toMatch(new RegExp(`^value="${value}" aria-pressed="(true|false)" aria-label=`));
      expect(button.slice(0, button.indexOf("</button>"))).toContain(`{{svg "${icon}" 16}}`);
      expect(button.slice(0, button.indexOf("</button>")).split(`"Key" "${key}" "Fallback" "${text}"`)).toHaveLength(3);
    }
  });
});
