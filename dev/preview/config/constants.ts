import pkg from "../../../package.json";

export const COMMANDS = {
  bun: "bun",
  docker: "docker",
  git: "git",
  ssh: "ssh",
  shell: "sh",
} as const;

export const COMPOSE = {
  file: "dev/docker-compose.yml",
  service: "forgejo",
  /** The default preview's Compose project and container; a preview on another port appends its port to both. */
  project: "forgejo-github-theme",
  container: "forgejo-github-theme-dev",
  /** The variables docker-compose.yml reads; the preview sets all of them. */
  environment: {
    container: "FORGEJO_PREVIEW_CONTAINER",
    port: "FORGEJO_PREVIEW_PORT",
    sshPort: "FORGEJO_PREVIEW_SSH_PORT",
  },
  /** The pinned Forgejo release of package.json; docker-compose.yml names the same image. */
  image: `code.forgejo.org/forgejo/forgejo:${pkg.forgejo}-rootless`,
} as const;

export const PREVIEW = {
  host: "127.0.0.1",
  port: 3000,
  sshPort: 2222,
  /** A preview on another port publishes SSH on its HTTP port plus this, so previews never share a port. */
  sshPortOffset: 10_000,
  healthPath: "/api/healthz",
  defaultUser: "alex",
  defaultPassword: "preview",
  defaultEmail: "alex@fixtures.local",
  defaultTheme: "github-auto",
  pollIntervalMs: 1_000,
  maxHealthAttempts: 60,
  watchIntervalMs: 500,
} as const;

export const AUTO_LOGIN = {
  environment: "FORGEJO_PREVIEW_AUTO_LOGIN",
  disabledValue: "false",
  templateDirectory: "dev/.generated/templates/custom",
  templateFile: "header.tmpl",
  loginPath: "/user/login",
} as const;

/** The preview applies the GitHub wording add-on unless this is "false". */
export const GITHUB_WORDING = {
  environment: "FORGEJO_PREVIEW_GITHUB_WORDING",
  disabledValue: "false",
} as const;

export const CONTAINER_PATHS = {
  css: "/var/lib/gitea/custom/public/assets/css",
  templates: "/var/lib/gitea/custom/templates",
  themeDist: "/workspace/theme-dist",
  themeTemplates: "/workspace/theme-templates",
} as const;

export const SOURCE_PATHS = [
  "theme.config.ts",
  "vite.config.ts",
  "src",
  "components",
  "public",
  "styles",
  "templates",
  "themes",
  "primer",
  "locales",
] as const;

export const ENVIRONMENT = {
  port: "FORGEJO_PREVIEW_PORT",
  user: "FORGEJO_PREVIEW_USER",
  password: "FORGEJO_PREVIEW_PASSWORD",
  email: "FORGEJO_PREVIEW_EMAIL",
} as const;

export const PREVIEW_COMMANDS = {
  start: "start",
  stop: "stop",
  sync: "sync",
  watch: "watch",
  seedFixtures: "seed",
  reset: "reset",
} as const;

export const ADMIN_CREATE_ARGS = ["admin", "user", "create"] as const;

export const FIXTURES = {
  directory: "dev/fixtures",
  databaseFile: "/var/lib/gitea/data/gitea.db",
  actionLogDirectory: "/var/lib/gitea/actions_log",
  actionArtifactDirectory: "/var/lib/gitea/actions_artifacts",
  localDatabaseFile: "dev/.generated/fixture-gitea.db",
  /** For fixture users other than the preview user; Forgejo's API requires at least eight characters. */
  userPassword: "preview-fixture",
} as const;
