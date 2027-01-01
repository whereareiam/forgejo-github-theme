import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { BRAND_ICON_FILES, writeBrandIcons } from "./brandIcons.ts";

const sourceDir = join(import.meta.dirname, "..", "public", "brand-icons");
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const readPngDimensions = (path: string): { width: number; height: number; colorType: number } => {
  const buf = readFileSync(path);
  expect(buf.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true);
  expect(buf.subarray(12, 16).toString("ascii")).toBe("IHDR");
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    colorType: buf[25],
  };
};

describe("brand icons add-on", () => {
  it("contains exactly the five Forgejo site icon assets and their attribution notice", () => {
    expect(readdirSync(sourceDir).sort()).toEqual([...BRAND_ICON_FILES].sort());
  });

  it("uses Primer monochrome light and dark tokens and CC-BY-SA 4.0 attribution in SVG icons", () => {
    for (const name of ["logo.svg", "favicon.svg"]) {
      const svg = readFileSync(join(sourceDir, name), "utf-8");
      expect(svg).toContain("<svg");
      expect(svg).toContain("https://forgejo.org/");
      expect(svg).toContain("CC-BY-SA 4.0");
      expect(svg).toContain("#1f2328");
      expect(svg).toContain("#656d76");
      expect(svg).toContain("prefers-color-scheme: dark");
      expect(svg).toContain("#f0f6fc");
      expect(svg).toContain("#8b949e");
    }
  });

  it("ships attribution, modifications, and CC-BY-SA 4.0 license terms in BRAND-ICONS-NOTICE.txt", () => {
    const notice = readFileSync(join(sourceDir, "BRAND-ICONS-NOTICE.txt"), "utf-8");
    expect(notice).toContain("https://forgejo.org/");
    expect(notice).toContain("CC-BY-SA 4.0");
    expect(notice).toContain("https://creativecommons.org/licenses/by-sa/4.0/");
    expect(notice).toContain("Changes made:");
  });

  it("provides valid PNG dimensions and color types for fallback and touch icons", () => {
    expect(readPngDimensions(join(sourceDir, "logo.png"))).toEqual({ width: 512, height: 512, colorType: 6 });
    expect(readPngDimensions(join(sourceDir, "favicon.png"))).toEqual({ width: 180, height: 180, colorType: 6 });
    expect(readPngDimensions(join(sourceDir, "apple-touch-icon.png"))).toEqual({
      width: 180,
      height: 180,
      colorType: 2,
    });
  });

  it("copies all brand icons into the target directory and fails when any icon is missing", () => {
    const temp = mkdtempSync(join(tmpdir(), "brand-icons-test-"));
    try {
      const out = join(temp, "public", "assets", "img");
      writeBrandIcons(sourceDir, out);
      expect(readdirSync(out).sort()).toEqual([...BRAND_ICON_FILES].sort());

      const incomplete = join(temp, "incomplete");
      writeBrandIcons(sourceDir, incomplete);
      rmSync(join(incomplete, "logo.svg"));
      expect(() => writeBrandIcons(incomplete, join(temp, "out2"))).toThrow("Missing brand icon asset");
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  });
});
