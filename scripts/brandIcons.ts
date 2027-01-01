import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

export const BRAND_ICON_FILES = [
  "BRAND-ICONS-NOTICE.txt",
  "apple-touch-icon.png",
  "favicon.png",
  "favicon.svg",
  "logo.png",
  "logo.svg",
] as const;

export const writeBrandIcons = (sourceDir: string, targetDir: string): void => {
  for (const file of BRAND_ICON_FILES) {
    const sourcePath = join(sourceDir, file);
    if (!existsSync(sourcePath)) throw new Error(`Missing brand icon asset: ${sourcePath}`);
  }
  rmSync(targetDir, { recursive: true, force: true });
  mkdirSync(targetDir, { recursive: true });
  for (const file of BRAND_ICON_FILES) cpSync(join(sourceDir, file), join(targetDir, file));
};
