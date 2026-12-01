import { expect, it } from "vitest";

import { PreviewConfig } from "./PreviewConfig.ts";

it("keeps the default preview on port 3000 under its existing names", () => {
  const config = new PreviewConfig("/repo", {});
  expect(config.port).toBe(3000);
  expect(config.previewUrl).toBe("http://127.0.0.1:3000");
  expect(config.composeProject).toBe("forgejo-github-theme");
  expect(config.composeEnvironment()).toEqual({
    FORGEJO_PREVIEW_CONTAINER: "forgejo-github-theme-dev",
    FORGEJO_PREVIEW_PORT: "3000",
    FORGEJO_PREVIEW_SSH_PORT: "2222",
  });
});

it("runs a preview on another port as a separate project, container and SSH port", () => {
  const config = new PreviewConfig("/repo", { FORGEJO_PREVIEW_PORT: "3010" });
  expect(config.previewUrl).toBe("http://127.0.0.1:3010");
  expect(config.healthUrl).toBe("http://127.0.0.1:3010/api/healthz");
  expect(config.previewGitUrl).toBe("http://alex:preview@127.0.0.1:3010");
  expect(config.composeProject).toBe("forgejo-github-theme-3010");
  expect(config.containerName).toBe("forgejo-github-theme-dev-3010");
  expect(config.composeEnvironment()).toEqual({
    FORGEJO_PREVIEW_CONTAINER: "forgejo-github-theme-dev-3010",
    FORGEJO_PREVIEW_PORT: "3010",
    FORGEJO_PREVIEW_SSH_PORT: "13010",
  });
});

it.each(["abc", "3000.5", "80", "60000"])("rejects the port %s", port => {
  expect(() => new PreviewConfig("/repo", { FORGEJO_PREVIEW_PORT: port })).toThrow(/FORGEJO_PREVIEW_PORT/);
});
