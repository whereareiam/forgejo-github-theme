import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

import pkg from "../../../package.json";
import { COMPOSE, PREVIEW } from "./constants.ts";

const compose = readFileSync(join(import.meta.dirname, "../../docker-compose.yml"), "utf8");

it("runs the Forgejo release that package.json pins", () => {
  const image = /^\s+image: (code\.forgejo\.org\/forgejo\/forgejo:\S+)$/m.exec(compose)?.[1];
  expect(image).toBe(`code.forgejo.org/forgejo/forgejo:${pkg.forgejo}-rootless`);
  expect(COMPOSE.image).toBe(image);
});

it("defaults the Compose file to the preview on port 3000", () => {
  // Plain `docker compose -f dev/docker-compose.yml …` must reach the same preview as `bun dev:forgejo`.
  const fallback = (variable: string) =>
    [...compose.matchAll(new RegExp(`\\$\\{${variable}:-([^}]*)\\}`, "g"))].map(([, value]) => value);
  expect(/^name: (\S+)$/m.exec(compose)?.[1]).toBe(COMPOSE.project);
  expect(fallback(COMPOSE.environment.container)).toEqual([COMPOSE.container]);
  expect(new Set(fallback(COMPOSE.environment.port))).toEqual(new Set([String(PREVIEW.port)]));
  expect(new Set(fallback(COMPOSE.environment.sshPort))).toEqual(new Set([String(PREVIEW.sshPort)]));
});
