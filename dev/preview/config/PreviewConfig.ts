import { join, resolve } from "node:path";

import { AUTO_LOGIN, COMPOSE, ENVIRONMENT, FIXTURES, GITHUB_WORDING, PREVIEW, SOURCE_PATHS } from "./constants.ts";

export class PreviewConfig {
  public readonly projectDirectory: string;
  public readonly composeFile: string;
  public readonly composeService = COMPOSE.service;
  /** The HTTP port; each port is a separate preview with its own project, container and data volume. */
  public readonly port: number;
  public readonly sshPort: number;
  public readonly composeProject: string;
  public readonly containerName: string;
  public readonly previewUrl: string;
  public readonly previewGitUrl: string;
  public readonly healthUrl: string;
  public readonly previewUser: string;
  public readonly previewPassword: string;
  public readonly previewEmail: string;
  public readonly autoLoginEnabled: boolean;
  public readonly themeTemplatesDirectory: string;
  public readonly githubWordingTemplatesDirectory: string;
  public readonly githubWordingEnabled: boolean;
  public readonly generatedTemplatesDirectory: string;
  public readonly autoLoginTemplateFile: string;
  public readonly themeAssetsDirectory: string;
  public readonly generatedAssetsDirectory: string;
  public readonly fixturesDirectory: string;
  public readonly fixtureDatabaseFile: string;
  public readonly sourcePaths: readonly string[];
  public readonly pollIntervalMs = PREVIEW.pollIntervalMs;
  public readonly maxHealthAttempts = PREVIEW.maxHealthAttempts;
  public readonly watchIntervalMs = PREVIEW.watchIntervalMs;

  public constructor(projectDirectory: string, environment: NodeJS.ProcessEnv = process.env) {
    this.projectDirectory = resolve(projectDirectory);
    this.composeFile = join(this.projectDirectory, COMPOSE.file);
    this.port = PreviewConfig.parsePort(environment[ENVIRONMENT.port]);
    const isDefault = this.port === PREVIEW.port;
    this.sshPort = isDefault ? PREVIEW.sshPort : this.port + PREVIEW.sshPortOffset;
    this.composeProject = isDefault ? COMPOSE.project : `${COMPOSE.project}-${this.port}`;
    this.containerName = isDefault ? COMPOSE.container : `${COMPOSE.container}-${this.port}`;
    this.previewUrl = `http://${PREVIEW.host}:${this.port}`;
    this.previewGitUrl = `http://${this.previewUserCredentials(environment)}@${PREVIEW.host}:${this.port}`;
    this.healthUrl = `${this.previewUrl}${PREVIEW.healthPath}`;
    this.previewUser = environment[ENVIRONMENT.user] ?? PREVIEW.defaultUser;
    this.previewPassword = environment[ENVIRONMENT.password] ?? PREVIEW.defaultPassword;
    this.previewEmail = environment[ENVIRONMENT.email] ?? PREVIEW.defaultEmail;
    this.autoLoginEnabled = environment[AUTO_LOGIN.environment] !== AUTO_LOGIN.disabledValue;
    this.themeTemplatesDirectory = join(this.projectDirectory, "dist/forgejo/templates");
    this.githubWordingTemplatesDirectory = join(this.projectDirectory, "dist/github-wording/templates");
    this.githubWordingEnabled = environment[GITHUB_WORDING.environment] !== GITHUB_WORDING.disabledValue;
    this.generatedTemplatesDirectory = join(this.projectDirectory, "dev/.generated/templates");
    this.autoLoginTemplateFile = join(this.projectDirectory, AUTO_LOGIN.templateDirectory, AUTO_LOGIN.templateFile);
    this.themeAssetsDirectory = join(this.projectDirectory, "dist/forgejo/public/assets");
    this.generatedAssetsDirectory = join(this.projectDirectory, "dev/.generated/public/assets");
    this.fixturesDirectory = join(this.projectDirectory, FIXTURES.directory);
    this.fixtureDatabaseFile = join(this.projectDirectory, FIXTURES.localDatabaseFile);
    this.sourcePaths = SOURCE_PATHS.map(path => join(this.projectDirectory, path));
  }

  /** The variables docker-compose.yml needs to run this preview. */
  public composeEnvironment(): Record<string, string> {
    return {
      [COMPOSE.environment.container]: this.containerName,
      [COMPOSE.environment.port]: String(this.port),
      [COMPOSE.environment.sshPort]: String(this.sshPort),
    };
  }

  private static parsePort(value: string | undefined): number {
    if (value === undefined || value === "") return PREVIEW.port;
    const port = Number(value);
    if (!Number.isInteger(port) || port < 1024 || port + PREVIEW.sshPortOffset > 65_535) {
      throw new Error(
        `${ENVIRONMENT.port} must be a whole number from 1024 to ${65_535 - PREVIEW.sshPortOffset}, got "${value}"`
      );
    }
    return port;
  }

  private previewUserCredentials(environment: NodeJS.ProcessEnv): string {
    const user = environment[ENVIRONMENT.user] ?? PREVIEW.defaultUser;
    const password = environment[ENVIRONMENT.password] ?? PREVIEW.defaultPassword;
    return `${encodeURIComponent(user)}:${encodeURIComponent(password)}`;
  }
}
