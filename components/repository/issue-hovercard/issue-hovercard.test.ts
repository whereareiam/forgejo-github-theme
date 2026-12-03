import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const script = readFileSync(new URL("./issue-hovercard.js", import.meta.url), "utf8");

class Node_ {
  children: Node_[] = [];
  parent: Node_ | null = null;
  className = "";
  dataset: Record<string, string> = {};
  style = {
    backgroundColor: "",
    color: "",
    properties: new Map<string, string>(),
    setProperty(name: string, value: string) {
      this.properties.set(name, value);
    },
  };
  textContent = "";
  innerHTML = "";
  href = "";
  tag: string;
  selectors: string[];
  constructor(tag: string, selectors: string[] = []) {
    this.tag = tag;
    this.selectors = selectors;
  }
  get classList() {
    return this.className.split(" ").filter(Boolean);
  }
  removeAttribute(name: string) {
    if (name === "class") this.className = "";
  }
  matches(selector: string) {
    return this.selectors.includes(selector);
  }
  querySelector(selector: string): Node_ | null {
    for (const child of this.children) {
      if (child.tag === selector || child.selectors.includes(selector)) return child;
      const inner = child.querySelector(selector);
      if (inner) return inner;
    }
    return null;
  }
  append(...nodes: (Node_ | string)[]) {
    for (const node of nodes) {
      const child = typeof node === "string" ? Object.assign(new Node_("#text"), { textContent: node }) : node;
      child.parent?.children.splice(child.parent.children.indexOf(child), 1);
      child.parent = this;
      this.children.push(child);
    }
  }
  replaceChildren(...nodes: (Node_ | string)[]) {
    this.children = [];
    this.append(...nodes);
  }
  replaceWith(node: Node_) {
    const parent = this.parent!;
    parent.children[parent.children.indexOf(this)] = node;
    node.parent = parent;
    this.parent = null;
  }
}

function card(icon: string, labels: { background: string; color: string; html: string }[] = []) {
  const small = new Node_("small");
  const header = new Node_("p");
  header.append(small);
  const svg = new Node_("svg");
  svg.className = `svg ${icon} text green`;
  const title = new Node_("p");
  title.append(svg);
  const description = new Node_("p");
  const list = new Node_("div", [".labels-list"]);
  for (const label of labels) {
    const item = new Node_("div");
    item.style.backgroundColor = label.background;
    item.style.color = label.color;
    item.innerHTML = label.html;
    list.append(item);
  }
  const root = new Node_("div", ["#issue-info-popup"]);
  root.append(header, title, description, list);
  return { root, small, svg, title, description, list };
}

type Issue = Record<string, unknown>;

function fixture(options: { issue?: Issue; html?: string; ok?: boolean; markupOk?: boolean } = {}) {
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
  const reference = (pathname: string, contains: (node: unknown) => boolean) =>
    Object.assign(new Node_("a"), { pathname, _tippy: { popper: { contains }, popperInstance: popper } });
  // Two links with a tippy instance each; only the one whose popper holds the card is its reference.
  const links = [
    reference("/acme/webapp/issues/1", () => false),
    reference("/acme/webapp/issues/6#c1", node => node === owned),
  ];
  const document = {
    currentScript: {
      dataset: {
        stateOpen: "Open",
        stateClosed: "Closed",
        stateMerged: "Merged",
        stateDraft: "Draft",
        repositoryOnDate: "{repository} on {date}",
      },
    },
    documentElement: { lang: "en-US" },
    body: {},
    querySelectorAll: (selector: string) => (selector === "a.ref-issue" ? links : []),
    createElement: (tag: string) => new Node_(tag),
  };
  class FormData_ extends Map<string, string> {}
  class MutationObserver_ {
    constructor(callback: typeof observer) {
      observer = callback;
    }
    observe() {}
  }
  runInNewContext(script, {
    document,
    window: { config: { csrfToken: "token" } },
    fetch,
    FormData: FormData_,
    MutationObserver: MutationObserver_,
    Date,
  });
  const open = (root: Node_) => {
    owned = root;
  };
  const add = (root: Node_) => {
    observer([{ addedNodes: [root] }]);
    return new Promise(resolve => setTimeout(resolve, 0));
  };
  return { requests, open, add, popper };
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
    const [link, on, date] = c.small.children;
    expect(link.className).toBe("theme-hovercard-repository");
    expect([link.href, link.textContent, on.textContent, date.textContent]).toEqual([
      "/acme/webapp",
      "acme/webapp",
      " on ",
      "Mar 5, 2020",
    ]);
    const state = c.title.children[0];
    expect(state.className).toBe("theme-hovercard-state octicon-issue-opened text green");
    expect(state.children.map(child => child.textContent)).toEqual(["", "Open"]);
    expect(c.root.children[2].className).toBe("theme-hovercard-body markdown");
    expect(c.root.children[2].innerHTML).toBe("<p><strong>bold</strong></p>");
    const pill = c.list.children[0];
    expect(pill.className).toBe("repository-label");
    expect(pill.style.properties.get("--repository-label-color")).toBe("rgb(215, 58, 74)");
    expect(pill.style.properties.get("--repository-label-foreground")).toBe("rgb(255, 255, 255)");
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
    expect(c.title.children[0].children[1].textContent).toBe(word);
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
      expect(c.small.children).toEqual([]);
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
