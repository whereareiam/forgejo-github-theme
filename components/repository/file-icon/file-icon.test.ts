import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { buildFileIcons, fileIconModule, fileIconPackageDirectory } from "../../../scripts/fileIcons.ts";

const root = new URL("../../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const loader = read("components/repository/file-icon/loader.js");
const moduleUrl = new URL("./file-icon.js", import.meta.url).href;
// The resolver is plain browser JavaScript; imported by URL, it needs no declarations.
const { fileIconHook, resolveFileIcon, start } = await import(moduleUrl);

const { mapping } = buildFileIcons(fileIconPackageDirectory(new URL(root).pathname));
const icons = "/assets/img/file-icons";
const src = (icon: string) => `${icons}/${icon}.svg?v=${mapping.version}`;

type Records = { type: string; target?: FakeElement; addedNodes?: FakeElement[] }[];

// Just enough of the DOM for the resolver: the hook, its children and the selectors file-icon.js queries.
class FakeElement {
  readonly nodeType = 1;
  readonly tag: string;
  children: FakeElement[] = [];
  parent: FakeElement | null = null;
  attributes = new Map<string, string>();
  dataset: Record<string, string> = {};
  className = "";

  constructor(tag: string, name?: string) {
    this.tag = tag;
    if (name !== undefined) this.dataset.themeFileName = name;
  }
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
  getAttribute(name: string) {
    return this.attributes.get(name) ?? null;
  }
  append(...nodes: FakeElement[]) {
    for (const node of nodes) {
      node.parent = this;
      this.children.push(node);
    }
    return this;
  }
  replaceWith(node: FakeElement) {
    const siblings = this.parent!.children;
    siblings[siblings.indexOf(this)] = node;
    node.parent = this.parent;
    this.parent = null;
  }
  matches(selector: string) {
    if (selector !== fileIconHook) throw new Error(`Unexpected selector ${selector}`);
    return this.dataset.themeFileName !== undefined;
  }
  closest(selector: string) {
    for (let current: FakeElement | null = this; current; current = current.parent)
      if (current.matches(selector)) return current;
    return null;
  }
  querySelectorAll(selector: string): FakeElement[] {
    return this.children.flatMap(child => [
      ...(child.matches(selector) ? [child] : []),
      ...child.querySelectorAll(selector),
    ]);
  }
  querySelector(selector: string) {
    if (selector !== ":scope > svg, :scope > img.theme-file-icon") throw new Error(`Unexpected selector ${selector}`);
    return (
      this.children.find(
        child => child.tag === "svg" || (child.tag === "img" && child.className === "theme-file-icon")
      ) ?? null
    );
  }
  get icon() {
    const icon = this.querySelector(":scope > svg, :scope > img.theme-file-icon");
    return icon?.tag === "img" ? icon.getAttribute("src") : icon?.tag;
  }
}

// A row of the file list (templates/repo/view_list.tmpl) and a file of the source tree (repo-source-browser.js).
const listRow = (name: string) => new FakeElement("div", name).append(new FakeElement("svg"), new FakeElement("a"));
const treeRow = (name: string) => new FakeElement("a", name).append(new FakeElement("svg"), new FakeElement("span"));

function page({ dark = true, rows = [] as FakeElement[] } = {}) {
  const body = new FakeElement("body").append(...rows);
  const style = { dark, switch: "" };
  let observed: ((records: Records) => void) | undefined;
  let schemeChanged = () => {};
  const view = {
    getComputedStyle: () => ({
      getPropertyValue: (name: string) =>
        ({ "--is-dark-theme": ` ${style.dark}`, "--custom-file-icons": style.switch })[name] ?? "",
    }),
    MutationObserver: class {
      constructor(callback: (records: Records) => void) {
        observed = callback;
      }
      observe(target: FakeElement, options: Record<string, unknown>) {
        expect(target).toBe(body);
        expect(options).toMatchObject({ subtree: true, childList: true, attributeFilter: ["data-theme-file-name"] });
      }
    },
    matchMedia: () => ({ addEventListener: (_name: string, listener: () => void) => (schemeChanged = listener) }),
  };
  const document = {
    defaultView: view,
    body,
    documentElement: {},
    createElement: (tag: string) => new FakeElement(tag),
    querySelectorAll: (selector: string) => body.querySelectorAll(selector),
    currentScript: { dataset: {} as Record<string, string> },
  };
  return {
    document,
    body,
    style,
    observe: (records: Records) => observed!(records),
    get observing() {
      return observed !== undefined;
    },
    changeScheme: (dark: boolean) => {
      style.dark = dark;
      schemeChanged();
    },
  };
}

describe("file icon resolver", () => {
  const dark = (name: string) => resolveFileIcon(name, mapping, false);
  const light = (name: string) => resolveFileIcon(name, mapping, true);

  it("takes the exact file name first", () => {
    expect(dark("package.json")).toBe("nodejs");
    expect(dark("dockerfile")).toBe("docker");
    expect(dark(".eslintrc")).toBe("eslint");
    // An exact name wins over its extension: .json alone is the JSON icon.
    expect(dark("tsconfig.json")).toBe(mapping.fileNames["tsconfig.json"]);
    expect(dark("tsconfig.json")).not.toBe(dark("other.json"));
  });

  it("compares names and extensions without case, as the manifest is meant", () => {
    expect(dark("README.md")).toBe("readme");
    expect(dark("Dockerfile")).toBe("docker");
    expect(dark("Makefile")).toBe("makefile");
    expect(dark("CLAUDE.md")).toBe("claude");
    expect(dark("MAIN.GO")).toBe("go");
  });

  it("takes the longest matching dotted extension", () => {
    expect(dark("index.ts")).toBe("typescript");
    expect(dark("types.d.ts")).toBe("typescript-def");
    expect(dark("app.spec.ts")).toBe("test-ts");
    // Only the parts after a dot count: "spec.ts" itself is an extension, "pec.ts" never one.
    expect(dark("my.app.spec.ts")).toBe("test-ts");
  });

  it("uses the light associations on a light theme and the others where it has none", () => {
    expect(dark("config.toml")).toBe("toml");
    expect(light("config.toml")).toBe("toml_light");
    expect(light("index.ts")).toBe("typescript");
    expect(Object.keys(mapping.light.fileNames).length).toBeGreaterThan(0);
  });

  it("finds no icon for a name the set does not know, so the octicon stays", () => {
    for (const name of ["notes", "archive.unknownextension", "file.", "constructor", "x.__proto__", "toString"])
      expect(dark(name), name).toBeUndefined();
  });
});

describe("file icon generation", () => {
  it("keeps only file associations, lower-cased, of icons that exist in the package", () => {
    const { icons } = buildFileIcons(fileIconPackageDirectory(new URL(root).pathname));
    const tables = [mapping.fileNames, mapping.fileExtensions, mapping.light.fileNames, mapping.light.fileExtensions];
    for (const table of tables)
      for (const [key, icon] of Object.entries(table)) {
        expect(key).toBe(key.toLowerCase());
        expect(key).not.toContain("/");
        expect(icons.has(icon), icon).toBe(true);
      }
    expect(new Set(tables.flatMap(Object.values))).toEqual(new Set(icons.keys()));
    // No folder icons: the folders keep Forgejo's.
    expect([...icons.keys()].some(icon => icon.startsWith("folder"))).toBe(false);
    expect(mapping.version).toMatch(/^[0-9a-f]{10}$/);
  });

  it("writes the mapping as the default export of a module that says where it came from", () => {
    const module = fileIconModule(mapping, "1.2.3");
    expect(module.startsWith("// Generated by scripts/fileIcons.ts from material-icon-theme 1.2.3; do not edit.\n"));
    expect(module).toContain(`export default ${JSON.stringify(mapping)};`);
  });
});

describe("file icons on the page", () => {
  it("swaps the octicon of every named file in the file list and the source tree, and nothing else", () => {
    const rows = [
      listRow("main.go"),
      treeRow("README.md"),
      listRow("notes"),
      new FakeElement("div").append(new FakeElement("svg")),
    ];
    const p = page({ rows });
    start(p.document, mapping, icons);
    expect(rows.map(row => row.icon)).toEqual([src("go"), src("readme"), "svg", "svg"]);
    const image = rows[0].children[0];
    expect(image.className).toBe("theme-file-icon");
    expect(Object.fromEntries(image.attributes)).toEqual({ width: "16", height: "16", alt: "", src: src("go") });
  });

  it("swaps the rows that arrive later and an octicon the htmx morph puts back", () => {
    const row = listRow("main.go");
    const p = page({ rows: [row] });
    start(p.document, mapping, icons);
    // Forgejo's morph of the file list puts the server's octicon back in place of the icon.
    const octicon = new FakeElement("svg");
    row.children[0].replaceWith(octicon);
    p.observe([{ type: "childList", addedNodes: [octicon] }]);
    expect(row.icon).toBe(src("go"));
    // A folder opened in place, or the source tree building its rows.
    const list = new FakeElement("div").append(listRow("index.ts"), treeRow("lib.rs"));
    p.body.append(list);
    p.observe([{ type: "childList", addedNodes: [list] }]);
    expect(list.children.map(child => child.icon)).toEqual([src("typescript"), src("rust")]);
    // Its own swap settles: the icon it added is left as it is.
    const image = row.children[0];
    p.observe([{ type: "childList", addedNodes: [image] }]);
    expect(row.children[0]).toBe(image);
  });

  it("follows a renamed row and puts the octicon back when the new name has no icon", () => {
    const row = listRow("main.go");
    const octicon = row.children[0];
    const p = page({ rows: [row] });
    start(p.document, mapping, icons);
    row.dataset.themeFileName = "lib.rs";
    p.observe([{ type: "attributes", target: row }]);
    expect(row.icon).toBe(src("rust"));
    row.dataset.themeFileName = "notes";
    p.observe([{ type: "attributes", target: row }]);
    expect(row.children[0]).toBe(octicon);
  });

  it("resolves the light associations on a light theme and again when an auto theme changes scheme", () => {
    const row = treeRow("config.toml");
    const p = page({ dark: false, rows: [row] });
    start(p.document, mapping, icons);
    expect(row.icon).toBe(src("toml_light"));
    p.changeScheme(true);
    expect(row.icon).toBe(src("toml"));
    p.changeScheme(false);
    expect(row.icon).toBe(src("toml_light"));
  });
});

describe("file icon loader", () => {
  // Run as the browser runs a classic script. Vitest runs tests in a context without dynamic import for evaluated
  // code, so the script's import() goes through the test module's own.
  async function load(value: string) {
    const row = listRow("main.go");
    const p = page({ rows: [row] });
    p.style.switch = value;
    p.document.currentScript.dataset = {
      module: moduleUrl,
      mapping: `data:text/javascript,${encodeURIComponent(fileIconModule(mapping, "test"))}`,
      icons,
    };
    const computed = vi.fn(p.document.defaultView.getComputedStyle);
    const imports = (specifier: string) => import(specifier);
    new Function("document", "getComputedStyle", "imports", loader.replaceAll("import(", "imports("))(
      p.document,
      computed,
      imports
    );
    await new Promise(resolve => setTimeout(resolve, 50));
    return { row, p, computed };
  }

  it("does nothing more than read the switch while it is 0 or unset", async () => {
    for (const value of ["", "0", " 0", "none"]) {
      const { row, p, computed } = await load(value);
      expect(computed).toHaveBeenCalledTimes(1);
      expect(p.observing, value).toBe(false);
      expect(row.icon).toBe("svg");
    }
  });

  it("imports the resolver and the mapping it is given once the switch is 1", async () => {
    for (const value of ["1", " 1"]) {
      const { row, p } = await load(value);
      expect(p.observing).toBe(true);
      expect(row.icon).toBe(src("go"));
    }
  });
});

describe("file icon templates", () => {
  it("names plain files in the file list beside their octicon, and no folder, submodule or symlink", () => {
    const list = read("templates/repo/view_list.tmpl");
    expect(list).toContain(
      '<div class="repo-file-cell name muted-links"{{if eq (EntryIcon $entry) "file"}} data-theme-file-name="{{$entry.Name}}"{{end}}>'
    );
    // The octicon the resolver swaps is still the template's, so the list is unchanged while the switch is off.
    expect(list).toContain('{{svg (printf "octicon-%s" (EntryIcon $entry)) 16}}');
  });

  it("names the source tree's files from its script, with the octicon of its file template", () => {
    expect(read("public/assets/js/repo-source-browser.js")).toContain("row.dataset.themeFileName = node.name;");
    expect(read("templates/repo/source_tree.tmpl")).toContain(
      '<template id="repo-tree-file">{{svg "octicon-file" 16 "tree-file-icon"}}</template>'
    );
  });

  it("links the loader on every page with the versioned resolver, mapping and icon folder", () => {
    const assets = read("templates/base/component_assets.tmpl");
    expect(assets).toContain(
      '<script src="{{AssetUrlPrefix}}/js/components/repository/file-icon/loader.js" data-module="{{AssetUrlPrefix}}/js/components/repository/file-icon/file-icon.js" data-mapping="{{AssetUrlPrefix}}/js/components/repository/file-icon/mapping.js" data-icons="{{AssetUrlPrefix}}/img/file-icons" defer></script>'
    );
    expect(assets).toContain(
      '<link rel="stylesheet" href="{{AssetUrlPrefix}}/css/components/repository/file-icon/file-icon.css">'
    );
  });

  it("keeps the loader small and the stylesheet without !important", () => {
    expect(Buffer.byteLength(loader)).toBeLessThan(1024);
    expect(read("components/repository/file-icon/file-icon.css")).not.toContain("!important");
  });
});
