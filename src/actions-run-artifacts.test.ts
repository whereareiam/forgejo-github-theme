import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";

const script = readFileSync(new URL("../public/assets/js/actions-run-artifacts.js", import.meta.url), "utf8");

type Artifacts = { formatSize: (bytes: number) => string };

function artifacts(): Artifacts {
  const window: { themeActionsArtifacts?: Artifacts } = {};
  runInNewContext(script, { window });
  return window.themeActionsArtifacts as Artifacts;
}

it("formats sizes as GitHub's artifacts table does", () => {
  const { formatSize } = artifacts();
  // The sizes GitHub shows for a microsoft/vscode run's artifacts, with the byte counts its API reports.
  expect(formatSize(312)).toBe("312 Bytes");
  expect(formatSize(1)).toBe("1 Byte");
  expect(formatSize(0)).toBe("0 Bytes");
  expect(formatSize(458_279)).toBe("448 KB");
  expect(formatSize(1024)).toBe("1 KB");
  expect(formatSize(1925)).toBe("1.88 KB");
  expect(formatSize(3_974_103)).toBe("3.79 MB");
  expect(formatSize(5 * 1024 ** 3)).toBe("5 GB");
});
