import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const sidebar = readFileSync(new URL("../templates/repo/home_sidebar_bottom.tmpl", import.meta.url), "utf8");
const releaseList = readFileSync(new URL("../templates/repo/release/list.tmpl", import.meta.url), "utf8");
const script = /data-repo-latest-release[\s\S]*?<script>([\s\S]*?)<\/script>/.exec(sidebar)?.[1] ?? "";

const origin = "https://example.com";
const apiUrl = "/api/v1/repos/owner/repo/releases/latest";
const latestUrl = "/owner/repo/releases/latest";
const tagUrl = `${origin}/owner/repo/releases/tag/v1.2.0`;

/** A release page as the theme's release/list.tmpl renders it. */
type ReleasePage = { title: string | null; stable: boolean };
type Answer =
  | { ok: true; url: string; json: unknown }
  | { ok: true; url: string; page: ReleasePage }
  | { status: number; url?: string };

/** Runs the card's script with `fetch` answering each URL from `answers`, and resolves once it settles. */
async function run(
  answers: Record<string, Answer>,
  paths: { apiUrl?: string; latestUrl: string } = { apiUrl, latestUrl }
) {
  const title = { textContent: "Loading…" };
  const time = { setAttribute: vi.fn() };
  const card = {
    dataset: paths,
    href: "/owner/repo/releases",
    classList: { add: vi.fn() },
    remove: vi.fn(),
    querySelector: (selector: string) =>
      ({ "[data-release-title]": title, "[data-release-date] relative-time": time })[selector] ?? null,
  };
  const count = { remove: vi.fn() };
  const empty = { hidden: true };
  const elements: Record<string, unknown> = {
    "[data-repo-latest-release]": card,
    "[data-release-count]": count,
    "[data-release-empty]": empty,
  };
  const pages = new Map<string, ReleasePage>();
  const fetch = vi.fn(async (url: string) => {
    const answer = answers[url];
    if (!answer) throw new TypeError("Failed to fetch");
    if (!("ok" in answer)) return { ok: false, status: answer.status, url: answer.url ?? origin + url };
    if ("json" in answer) return { ok: true, url: answer.url, json: async () => answer.json };
    const html = `<html data-page="${pages.size}"></html>`;
    pages.set(html, answer.page);
    return { ok: true, url: answer.url, text: async () => html };
  });
  class DOMParser {
    parseFromString(html: string) {
      const page = pages.get(html);
      if (!page) throw new Error("parsed something other than the fetched page");
      const nodes: Record<string, unknown> = {
        ".github-release-title > a:not(.github-release-latest)":
          page.title === null ? null : { textContent: `\n${page.title}\n` },
        ".github-release-title > .github-release-latest": page.stable ? {} : null,
        ".github-release-byline relative-time": { getAttribute: () => "2026-12-01T10:00:00Z" },
      };
      return { querySelector: (selector: string) => nodes[selector] ?? null };
    }
  }
  const document = { querySelector: (selector: string) => elements[selector] ?? null };
  runInNewContext(script, { document, fetch, DOMParser, URL, location: { href: `${origin}/owner/repo`, origin } });
  await vi.waitFor(() => expect(card.classList.add.mock.calls.length + card.remove.mock.calls.length).toBe(1));
  return { card, title, time, count, empty, fetch };
}

const releasePage = { ok: true, url: tagUrl, page: { title: "Version 1.2.0", stable: true } } as const;

function expectCard(result: Awaited<ReturnType<typeof run>>, title: string, requests: number) {
  expect(result.title.textContent).toBe(title);
  expect(result.card.href).toBe("/owner/repo/releases/tag/v1.2.0");
  expect(result.time.setAttribute).toHaveBeenCalledWith("datetime", "2026-12-01T10:00:00Z");
  expect(result.count.remove).not.toHaveBeenCalled();
  expect(result.fetch).toHaveBeenCalledTimes(requests);
}

describe("latest release card", () => {
  it("asks the API only about a public repository of a public owner", () => {
    expect(script).not.toBe("");
    expect(sidebar).toContain(
      '{{if and (not .Repository.IsPrivate) .Repository.Owner.Visibility.IsPublic}}data-api-url="{{AppSubUrl}}/api/v1/repos/{{.Repository.OwnerName}}/{{.Repository.Name}}/releases/latest" {{end}}data-latest-url="{{.RepoLink}}/releases/latest"'
    );
  });

  it("fills the card from the API with one request", async () => {
    const json = { name: "", tag_name: "v1.2.0", published_at: "2026-12-01T10:00:00Z" };
    expectCard(await run({ [apiUrl]: { ok: true, url: origin + apiUrl, json } }), "v1.2.0", 1);
  });

  it("reads the release page for a repository that skips the API, or when the API refuses", async () => {
    expectCard(await run({ [latestUrl]: releasePage }, { latestUrl }), "Version 1.2.0", 1);
    expectCard(await run({ [apiUrl]: { status: 404 }, [latestUrl]: releasePage }), "Version 1.2.0", 2);
  });

  it("falls back to the tag count when the web route itself answers 404", async () => {
    const result = await run({ [latestUrl]: { status: 404 } }, { latestUrl });
    expect(result.card.remove).toHaveBeenCalled();
    expect(result.count.remove).toHaveBeenCalled();
    expect(result.empty.hidden).toBe(false);
  });

  it("removes only the card, and keeps the count, on any other failure", async () => {
    const failures: Answer[] = [
      { status: 500 },
      { status: 404, url: tagUrl },
      { ok: true, url: `${origin}/user/login`, page: { title: "Sign in", stable: true } },
      {
        ok: true,
        url: "https://other.example/owner/repo/releases/tag/v1.2.0",
        page: { title: "Spoofed", stable: true },
      },
      { ok: true, url: `${origin}/owner/other/releases/tag/v1.2.0`, page: { title: "Other", stable: true } },
      { ok: true, url: tagUrl, page: { title: "v2.0-rc1", stable: false } },
      { ok: true, url: tagUrl, page: { title: null, stable: true } },
    ];
    for (const failure of [...failures, undefined]) {
      const result = await run(failure ? { [latestUrl]: failure } : {}, { latestUrl });
      expect(result.card.remove).toHaveBeenCalled();
      expect(result.count.remove).not.toHaveBeenCalled();
      expect(result.empty.hidden).toBe(true);
    }
  });

  it("reads markup the theme's release page renders", () => {
    const heading = /<h2 class="github-release-title">([\s\S]*?)<\/h2>/.exec(releaseList)?.[1] ?? "";
    // The title is the heading's first link. The marker is a link of its own, hidden, on every published, stable release.
    expect(heading).toMatch(/^\s*<a href="\{\{\$\.RepoLink\}\}\/releases\/tag\/[^"]*">\{\{\$release\.Title\}\}<\/a>/);
    expect(heading).toMatch(
      /\{\{if \$release\.IsDraft\}\}[\s\S]*\{\{else if \$release\.IsPrerelease\}\}[\s\S]*\{\{else if not \$release\.IsTag\}\}\s*<a class="github-release-latest"/
    );
    const byline = /<div class="github-release-byline">([\s\S]*?)github-release-ref/.exec(releaseList)?.[1] ?? "";
    expect(byline).toContain("{{DateUtils.TimeSince $release.CreatedUnix}}");
  });
});
