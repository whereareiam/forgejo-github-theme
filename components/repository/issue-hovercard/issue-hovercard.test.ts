import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { parseHTML } from "linkedom";
import { describe, expect, it, vi } from "vitest";

const script = readFileSync(new URL("./issue-hovercard.js", import.meta.url), "utf8");

const { document: cards } = parseHTML("<html><body></body></html>");
function card(icon: string, labels: { background: string; color: string; html: string }[] = []) {
  const root = cards.createElement("div");
  root.id = "issue-info-popup";
  root.innerHTML = '<p><small></small></p><p><svg></svg></p><p></p><div class="labels-list"></div>';
  const [header, title, description, list] = root.children;
  const small = header.querySelector("small")!;
  const svg = title.querySelector("svg")!;
  svg.setAttribute("class", "svg " + icon + " text green");
  for (const label of labels) {
    const item = cards.createElement("div");
    item.style.backgroundColor = label.background;
    item.style.color = label.color;
    item.innerHTML = label.html;
    list.append(item);
  }
  return { root, small, svg, title, description, list };
}

type Issue = Record<string, unknown>;

function fixture(options: { issue?: Issue; html?: string; ok?: boolean; markupOk?: boolean; page?: string } = {}) {
  let observer: (records: { addedNodes: unknown[] }[]) => void = () => {};
  const issue = options.issue ?? {
    state: "open",
    pull_request: null,
    body: "**bold**",
    created_at: "2020-03-05T10:00:00Z",
    repository: { full_name: "acme/webapp" },
  };
  const requests: { url: string; init?: { method?: string; body?: Map<string, string>; headers?: unknown } }[] = [];
  const fetch = vi.fn(async (url: string, init?: { method?: string; body?: Map<string, string> }) => {
    requests.push({ url, init });
    if (url.endsWith("/markup"))
      return {
        ok: options.markupOk ?? true,
        status: 200,
        text: async () => options.html ?? "<p><strong>bold</strong></p>",
      };
    return { ok: options.ok ?? true, json: async () => issue };
  });
  const popper = { update: vi.fn() };
  let owned: unknown = null;
  const { document } = parseHTML(
    '<html lang="en-US"><body><div class="markup"><a class="ref-issue" href="/acme/webapp/issues/1">#1</a><a class="ref-issue" href="/acme/webapp/issues/6#c1">#6</a></div>' +
      (options.page ?? "") +
      "</body></html>"
  );
  const [other, source] = document.querySelectorAll("a.ref-issue");
  Object.assign(other, { _tippy: { popper: { contains: () => false } } });
  Object.assign(source, {
    _tippy: { popper: { contains: (node: unknown) => node === owned }, popperInstance: popper },
  });
  Object.assign(document, {
    currentScript: {
      dataset: {
        stateOpen: "Open",
        stateClosed: "Closed",
        stateMerged: "Merged",
        stateDraft: "Draft",
        repositoryOnDate: "{repository} on {date}",
      },
    },
  });
  class FormData_ extends Map<string, string> {}
  class MutationObserver_ {
    constructor(callback: typeof observer) {
      observer = callback;
    }
    observe() {}
  }
  runInNewContext(script, {
    document,
    URL,
    location: new URL("https://forge.test/"),
    window: { config: { csrfToken: "token" } },
    fetch,
    FormData: FormData_,
    MutationObserver: MutationObserver_,
    Date,
  });
  const open = (root: ReturnType<typeof card>["root"]) => {
    owned = root;
  };
  const add = (root: ReturnType<typeof card>["root"]) => {
    observer([{ addedNodes: [root] }]);
    return new Promise(resolve => setTimeout(resolve, 0));
  };
  return { requests, open, add, popper, document, source };
}

describe("issue hovercard", () => {
  it("rebuilds the card with the link, the state, the date, the rendered description and the pills", async () => {
    const f = fixture();
    const c = card("octicon-issue-opened", [
      { background: "rgb(215, 58, 74)", color: "rgb(255, 255, 255)", html: "bug" },
    ]);
    f.open(c.root);
    await f.add(c.root);

    expect(f.requests.map(request => request.url)).toEqual(["/acme/webapp/issues/6/info", "/acme/webapp/markup"]);
    expect(f.requests[1].init?.body?.get("text")).toBe("**bold**");
    expect(f.requests[1].init?.body?.get("context")).toBe("/acme/webapp");
    expect(f.requests[1].init?.headers).toEqual({ "X-Csrf-Token": "token" });
    const [link, on, date] = c.small.childNodes;
    expect(c.small.querySelector("a")?.className).toBe("theme-hovercard-repository");
    expect([
      c.small.querySelector("a")?.getAttribute("href"),
      link.textContent,
      on.textContent,
      date.textContent,
    ]).toEqual(["/acme/webapp", "acme/webapp", " on ", "Mar 5, 2020"]);
    const state = c.title.children[0];
    expect(state.className).toBe("theme-hovercard-state octicon-issue-opened text green");
    expect([...state.childNodes].map(child => child.textContent)).toEqual(["", "Open"]);
    expect(c.root.children[2].className).toBe("theme-hovercard-body markdown");
    expect(c.root.children[2].innerHTML).toBe("<p><strong>bold</strong></p>");
    const pill = c.list.children[0];
    expect(pill.className).toBe("repository-label");
    expect(pill.style.getPropertyValue("--repository-label-color")).toBe("rgb(215, 58, 74)");
    expect(pill.style.getPropertyValue("--repository-label-foreground")).toBe("rgb(255, 255, 255)");
    expect(f.popper.update).toHaveBeenCalled();
  });

  it.each([
    [{ state: "closed", pull_request: { merged: true } }, "Merged"],
    [{ state: "closed", pull_request: { merged: false } }, "Closed"],
    [{ state: "open", pull_request: { merged: false, draft: true } }, "Draft"],
    [{ state: "closed", pull_request: null }, "Closed"],
  ])("words %j as %s", async (extra, word) => {
    const f = fixture({
      issue: { body: "", created_at: "2020-03-05T10:00:00Z", repository: { full_name: "a/b" }, ...extra },
    });
    const c = card("octicon-git-merge");
    f.open(c.root);
    await f.add(c.root);
    expect(c.title.children[0].childNodes[1].textContent).toBe(word);
    // No description leaves Forgejo's empty paragraph for the stylesheet to hide, and asks for no markup.
    expect(f.requests).toHaveLength(1);
    expect(c.root.children[2]).toBe(c.description);
  });

  it("leaves the card as Forgejo wrote it when the issue or its markup cannot be read", async () => {
    for (const options of [{ ok: false }, { markupOk: false }]) {
      const f = fixture(options);
      const c = card("octicon-issue-opened");
      f.open(c.root);
      await f.add(c.root);
      expect(c.small.children).toHaveLength(0);
      expect(c.title.children[0]).toBe(c.svg);
      expect(c.root.children[2]).toBe(c.description);
    }
  });

  it("does nothing for a card that no issue link opened, and enhances a card once", async () => {
    const f = fixture();
    const c = card("octicon-issue-opened");
    await f.add(c.root);
    expect(f.requests).toEqual([]);
    f.open(c.root);
    await f.add(c.root);
    await f.add(c.root);
    expect(f.requests).toHaveLength(2);
  });
});

describe("Markdown reference status", () => {
  const timeline =
    '<div class="ui timeline"><div data-timeline-kind="reference"><div class="detail"><a href="/acme/webapp/pulls/6"><span class="issue-reference-state" aria-label="Draft"><svg class="octicon-git-pull-request-draft"></svg></span></a></div></div></div>';
  const links =
    '<div class="markdown"><del><a class="ref-issue" href="/Acme/webapp/pulls/6?x=1#note">!6</a></del><a class="ref-issue" href="/other/webapp/issues/6">other</a><a class="ref-issue" href="https://other.example/acme/webapp/issues/6">external</a><a class="ref-issue ref-external-issue" href="/acme/webapp/issues/6">tracker</a><a href="/acme/webapp/issues/6">custom label</a></div>';
  const icon = ".theme-reference-status";
  it("uses the timeline without fetching and respects repository, origin and Markdown formatting", () => {
    const f = fixture({ page: timeline + links });
    expect(f.requests).toEqual([]);
    expect(f.source.querySelector(icon)?.getAttribute("aria-label")).toBe("Draft");
    expect(f.document.querySelector("del .octicon-git-pull-request-draft")).toBeTruthy();
    expect(f.document.querySelector("del")?.textContent).toBe("!6");
    expect(f.document.querySelectorAll(icon)).toHaveLength(2);
    expect(f.document.querySelector(".issue-reference-state svg")).toBeTruthy();
  });
  it("updates every matching link from one hovercard and reuses the result on dynamic content", async () => {
    const f = fixture({ page: links });
    expect(f.document.querySelector(icon)).toBeNull();
    const c = card("octicon-issue-opened");
    f.open(c.root);
    await f.add(c.root);
    expect(f.document.querySelectorAll(icon)).toHaveLength(2);
    const added = f.document.createElement("div");
    added.innerHTML = links;
    f.document.body.append(added);
    await f.add(added);
    await f.add(added);
    expect(added.querySelectorAll(icon)).toHaveLength(1);
    expect(added.querySelector(icon)?.getAttribute("aria-label")).toBe("Open");
    expect(f.requests.map(r => r.url)).toEqual(["/acme/webapp/issues/6/info", "/acme/webapp/markup"]);
  });
  it("uses later hovercard information even when rendering the body fails", async () => {
    const f = fixture({ page: timeline, markupOk: false });
    const c = card("octicon-issue-opened");
    f.open(c.root);
    await f.add(c.root);
    expect(f.source.querySelectorAll(icon)).toHaveLength(1);
    expect(f.source.querySelector(icon)?.getAttribute("aria-label")).toBe("Open");
    expect(c.title.firstElementChild).toBe(c.svg);
  });
  it("keeps unavailable status unknown", async () => {
    const f = fixture({ ok: false });
    const c = card("octicon-issue-opened");
    f.open(c.root);
    await f.add(c.root);
    expect(f.source.querySelector(icon)).toBeNull();
    expect(f.requests).toHaveLength(1);
  });
});
