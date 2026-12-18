import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const script = readFileSync(new URL("../public/assets/js/pull-favicon.js", import.meta.url), "utf8");

function render(state: string, missing = false) {
  const icon = { href: "/instance/assets/img/favicon.svg" };
  const append = vi.fn();
  const context = {
    beginPath() {},
    arc: vi.fn(),
    fill() {},
    stroke: vi.fn(),
    drawImage: vi.fn(),
    fillStyle: "",
    strokeStyle: "",
  };
  const document = {
    currentScript: { dataset: { state, missingChecks: missing ? "" : undefined } },
    head: { querySelector: (selector: string) => (selector === 'link[rel="icon"]' ? icon : null), append },
    createElement: (tag: string) =>
      tag === "canvas" ? { getContext: () => context, toDataURL: () => "data:image/png;base64,icon" } : {},
  };
  const image = new EventTarget();
  runInNewContext(script, {
    document,
    Image: class {
      constructor() {
        return image;
      }
    },
    Path2D: class {
      path: string;
      constructor(path: string) {
        this.path = path;
      }
    },
    getComputedStyle: () => ({ getPropertyValue: (token: string) => token }),
  });
  expect(append).not.toHaveBeenCalled();
  image.dispatchEvent(new Event("load"));
  return { append, context, image, icon };
}

describe("pull request favicon", () => {
  it("badges the instance icon after loading it and leaves the original intact", () => {
    const { append, context, image, icon } = render("success");
    expect(image).toHaveProperty("src", "/instance/assets/img/favicon.svg");
    expect(context.drawImage).toHaveBeenCalledWith(image, 0, 0, 32, 32);
    expect(context.strokeStyle).toBe("--color-green");
    expect(context.stroke).toHaveBeenCalledOnce();
    expect(append).toHaveBeenCalledWith({ rel: "icon", type: "image/png", href: "data:image/png;base64,icon" });
    expect(icon.href).toBe("/instance/assets/img/favicon.svg");
  });

  it("draws the pending dot for checks in progress or still required", () => {
    for (const state of ["pending", "", "success"]) {
      const { context } = render(state, state !== "pending");
      expect(context.fillStyle).toBe("--color-yellow");
      expect(context.arc).toHaveBeenCalledTimes(2);
      expect(context.stroke).not.toHaveBeenCalled();
    }
  });

  it("keeps a failed check visible even when another check is missing", () => {
    for (const state of ["failure", "error", "warning"]) {
      const { context } = render(state, true);
      expect(context.strokeStyle).toBe("--color-red");
      expect(context.stroke).toHaveBeenCalledOnce();
    }
  });

  it("leaves unreported and skipped checks without a badge", () => {
    for (const state of ["", "skipped"]) expect(render(state).append).not.toHaveBeenCalled();
  });
});
