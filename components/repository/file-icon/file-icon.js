// The resolver of the optional file icons, imported by loader.js only while --custom-file-icons is 1. A page names a
// file with data-theme-file-name on the element that holds the file's octicon (a row of the file list, a file of the
// source tree); this swaps that octicon for the material icon of the name, and leaves it when the name has none.

/** The element that names a file and holds its octicon. */
export const fileIconHook = "[data-theme-file-name]";

const own = (table, key) => (Object.hasOwn(table, key) ? table[key] : undefined);

/**
 * The icon of a file name, as VS Code and Gitea resolve the set: the exact name, then the longest dotted extension
 * (`a.spec.ts` tries `spec.ts`, then `ts`), each without case. On a light theme the light associations come first.
 * Undefined when nothing matches, so the page keeps its octicon.
 */
export function resolveFileIcon(name, mapping, light) {
  const lookup = (kind, key) => (light && own(mapping.light[kind], key)) || own(mapping[kind], key);
  const lower = name.toLowerCase();
  const exact = lookup("fileNames", lower);
  if (exact) return exact;
  const parts = lower.split(".");
  for (let i = 1; i < parts.length; i++) {
    const extension = parts.slice(i).join(".");
    const icon = extension && lookup("fileExtensions", extension);
    if (icon) return icon;
  }
  return undefined;
}

/**
 * Swaps the octicon of every named file in `document`, now and as rows arrive: the file list's commits load with an
 * htmx morph that puts the server's octicons back, a folder opened in place brings a new list, and the source tree
 * builds its rows itself. An auto theme follows the system's colour scheme, so the icons are resolved again when it
 * changes.
 */
export function start(document, mapping, iconDirectory) {
  const view = document.defaultView;
  // Forgejo's own test (isDarkTheme in web_src/js/utils.js): every theme sets it on :root, an auto theme by the
  // colour scheme it imports.
  const isLight = () =>
    view.getComputedStyle(document.documentElement).getPropertyValue("--is-dark-theme").trim().toLowerCase() !== "true";
  let light = isLight();
  // The octicon each icon replaced, put back when a name no longer resolves.
  const octicons = new WeakMap();

  function swap(hook) {
    const current = hook.querySelector(":scope > svg, :scope > img.theme-file-icon");
    if (!current) return;
    const icon = resolveFileIcon(hook.dataset.themeFileName, mapping, light);
    const swapped = octicons.has(current);
    if (!icon) {
      if (swapped) current.replaceWith(octicons.get(current));
      return;
    }
    const src = `${iconDirectory}/${icon}.svg?v=${mapping.version}`;
    if (swapped) {
      if (current.getAttribute("src") !== src) current.setAttribute("src", src);
      return;
    }
    const image = document.createElement("img");
    image.className = "theme-file-icon";
    image.setAttribute("width", "16");
    image.setAttribute("height", "16");
    image.setAttribute("alt", "");
    image.setAttribute("src", src);
    octicons.set(image, current);
    current.replaceWith(image);
  }

  const swapAll = (root = document) => {
    for (const hook of root.querySelectorAll(fileIconHook)) swap(hook);
  };

  new view.MutationObserver(records => {
    for (const record of records) {
      if (record.type === "attributes") swap(record.target);
      else
        for (const node of record.addedNodes) {
          if (node.nodeType !== 1) continue;
          // A row added, or an octicon put back into a row by the morph.
          const hook = node.closest(fileIconHook);
          if (hook) swap(hook);
          swapAll(node);
        }
    }
  }).observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["data-theme-file-name"],
  });
  view.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    light = isLight();
    swapAll();
  });
  swapAll();
}
