import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const sidebar = readFileSync(new URL("../templates/repo/home_sidebar_bottom.tmpl", import.meta.url), "utf8");
const packageList = readFileSync(new URL("../components/package/list/list.tmpl", import.meta.url), "utf8");
const script = /data-repo-packages[\s\S]*?<script>([\s\S]*?)<\/script>/.exec(sidebar)?.[1] ?? "";

const origin = "https://example.com";
const apiUrl = "/api/v1/packages/acme?limit=50";
const pageUrl = "/acme/webapp/packages";

type Row = { name: string; href: string };
type Answer = { ok: true; json: unknown } | { ok: true; url: string; rows: Row[] } | { status: number };

/** Runs the list's script with `fetch` answering each URL from `answers`, and resolves once it settles. */
async function run(answers: Record<string, Answer>, limit: number, withApi = true) {
  const items: Row[] = [];
  const list = {
    dataset: { ...(withApi ? { apiUrl } : {}), pageUrl, ownerLink: "/acme", repoName: "webapp", limit: String(limit) },
    append: (item: { link: Row }) => items.push({ name: item.link.name, href: item.link.href }),
    removeAttribute: vi.fn(),
    classList: { add: vi.fn() },
    remove: vi.fn(),
  };
  const document = {
    querySelector: () => list,
    getElementById: () => ({ content: { firstElementChild: { cloneNode: () => ({}) } } }),
    createElement: () => {
      const element = {
        href: "",
        name: "",
        link: { name: "", href: "" },
        append: (child: unknown, name?: string) =>
          name === undefined ? (element.link = child as Row) : (element.name = name),
      };
      return element;
    },
  };
  const pages = new Map<string, Row[]>();
  const fetch = vi.fn(async (url: string) => {
    const answer = answers[url];
    if (!answer) throw new TypeError("Failed to fetch");
    if (!("ok" in answer)) return { ok: false, status: answer.status, url: origin + url };
    if ("json" in answer) return { ok: true, url: origin + url, json: async () => answer.json };
    const html = `<html data-page="${pages.size}"></html>`;
    pages.set(html, answer.rows);
    return { ok: true, url: answer.url, text: async () => html };
  });
  class DOMParser {
    parseFromString(html: string) {
      const rows = pages.get(html);
      if (!rows) throw new Error("parsed something other than the fetched page");
      return {
        querySelectorAll: (selector: string) =>
          selector === ".theme-package-row .flex-item-title > a"
            ? rows.map(row => ({ textContent: `\n${row.name}\n`, getAttribute: () => row.href }))
            : [],
      };
    }
  }
  runInNewContext(script, { document, fetch, DOMParser, URL, location: { href: `${origin}/acme/webapp`, origin } });
  await vi.waitFor(() => expect(list.classList.add.mock.calls.length + list.remove.mock.calls.length).toBe(1));
  return { items, list, fetch };
}

const linked = (name: string, type = "generic") => ({ type, name, repository: { name: "webapp" } });
const page = (rows: Row[], url = origin + pageUrl): Answer => ({ ok: true, url, rows });
const row = (name: string, href = `/acme/-/packages/generic/${name}/1.0`) => ({ name, href });
const shown = (...names: string[]) => names.map(name => ({ name, href: `/acme/-/packages/generic/${name}` }));

describe("repository package list", () => {
  it("asks the API only about a public repository of a public owner", () => {
    expect(script).not.toBe("");
    expect(sidebar).toContain(
      'data-limit="{{if gt .NumPackages 5}}5{{else}}{{.NumPackages}}{{end}}" {{if and (not .Repository.IsPrivate) .Repository.Owner.Visibility.IsPublic}}data-api-url="{{AppSubUrl}}/api/v1/packages/{{.Repository.OwnerName}}?limit=50" {{end}}data-page-url="{{.RepoLink}}/packages"'
    );
  });

  it("lists the API's packages with one request when it names them all", async () => {
    const json = [
      linked("webapp-cli"),
      linked("webapp-cli"),
      { ...linked("lib"), repository: null },
      linked("Newtonsoft.Json", "nuget"),
    ];
    const result = await run({ [apiUrl]: { ok: true, json } }, 2);
    expect(result.items).toEqual([
      { name: "webapp-cli", href: "/acme/-/packages/generic/webapp-cli" },
      { name: "Newtonsoft.Json", href: "/acme/-/packages/nuget/newtonsoft.json" },
    ]);
    expect(result.fetch).toHaveBeenCalledTimes(1);
  });

  it("reads the package page for a repository that skips the API", async () => {
    const rows = [row("webapp-cli"), row("acme/tool", "/acme/-/packages/container/acme%2Ftool/sha256:abc")];
    const result = await run({ [pageUrl]: page(rows) }, 2, false);
    expect(result.items).toEqual([
      shown("webapp-cli")[0],
      { name: "acme/tool", href: "/acme/-/packages/container/acme%2Ftool" },
    ]);
    expect(result.fetch).toHaveBeenCalledTimes(1);
  });

  it("reads the package page when the API names fewer packages than the list shows", async () => {
    const result = await run(
      { [apiUrl]: { ok: true, json: [linked("b")] }, [pageUrl]: page([row("a"), row("b"), row("c")]) },
      3
    );
    expect(result.items).toEqual(shown("a", "b", "c"));
  });

  it("keeps the API's packages when the page fails or gives fewer of them", async () => {
    const pages: (Answer | undefined)[] = [
      { status: 500 },
      undefined,
      page([row("a")]),
      page([row("a"), row("b")], `${origin}/user/login`),
    ];
    for (const answer of pages) {
      const answers: Record<string, Answer> = { [apiUrl]: { ok: true, json: [linked("a"), linked("b")] } };
      if (answer) answers[pageUrl] = answer;
      expect((await run(answers, 3)).items).toEqual(shown("a", "b"));
    }
  });

  it("skips links that are not this owner's package versions, and removes an empty list", async () => {
    const rows = [
      row("Other owner", "/someone/-/packages/generic/thing/1.0"),
      row("Other origin", "https://other.example/acme/-/packages/generic/thing/1.0"),
      row("Package page", "/acme/-/packages/generic/thing"),
      row("webapp-cli"),
    ];
    expect((await run({ [pageUrl]: page(rows) }, 5, false)).items).toEqual(shown("webapp-cli"));
    // A page on another origin may link back to this one; the list still does not read it.
    const spoofed = page(
      [row("spoofed", `${origin}/acme/-/packages/generic/spoofed/1.0`)],
      "https://other.example/acme/webapp/packages"
    );
    expect((await run({ [pageUrl]: spoofed }, 5, false)).list.remove).toHaveBeenCalled();
    expect((await run({ [pageUrl]: { status: 404 } }, 5, false)).list.remove).toHaveBeenCalled();
  });

  it("reads markup the theme's package list renders", () => {
    const listRow =
      /<div class="theme-package-row">([\s\S]*?)<div class="flex-item-body">/.exec(packageList)?.[1] ?? "";
    expect(listRow).toMatch(
      /<div class="flex-item-title">\s*<a href="\{\{\.VersionWebLink\}\}">\{\{\.Package\.Name\}\}<\/a>/
    );
    expect(listRow.match(/<a /g)).toHaveLength(1);
  });
});
