import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const script = readFileSync(new URL("./user-hovercard.js", import.meta.url), "utf8");

class Node_ {
  tag: string;
  className = "";
  isConnected = true;
  children: (Node_ | string)[] = [];
  parent: Node_ | null = null;
  attributes = new Map<string, string>();
  style: Record<string, string> = {};
  src = "";
  href = "";
  alt = "";
  width = 0;
  height = 0;
  rect: { top: number; bottom: number; left: number; width: number; height: number };
  constructor(tag: string) {
    this.tag = tag;
    this.rect = { top: 0, bottom: 0, left: 0, width: 360, height: 200 };
  }
  append(...nodes: (Node_ | string)[]) {
    for (const node of nodes) {
      if (typeof node !== "string") node.parent = this;
      this.children.push(node);
    }
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter(child => child !== this);
    this.parent = null;
  }
  hasAttribute(name: string) {
    return this.attributes.has(name);
  }
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
  contains(node: unknown): boolean {
    return node === this || this.children.some(child => typeof child !== "string" && child.contains(node));
  }
  getBoundingClientRect() {
    return this.rect;
  }
  get text(): string {
    return this.children.map(child => (typeof child === "string" ? child : child.text)).join("");
  }
  find(className: string): Node_ | undefined {
    for (const child of this.children) {
      if (typeof child === "string") continue;
      if (child.className.split(" ").includes(className)) return child;
      const inner = child.find(className);
      if (inner) return inner;
    }
    return undefined;
  }
}

type Listener = (event: Record<string, unknown>) => void;
type Profile = Record<string, unknown>;

// What Forgejo's template renders for each sample number: the language's own plural form of "N followers", here the
// name of the form after the number.
function wording(language: string) {
  const rules = new Intl.PluralRules(language);
  const dataset: Record<string, string> = {};
  for (const key of ["followers", "following"])
    for (const sample of [0, 1, 2, 3, 5, 11, 100, 1000000])
      dataset[`${key}-${sample}`] = `${sample} ${key}:${rules.select(sample)}`;
  return dataset;
}

function fixture(profiles: Record<string, Profile | number> = {}, language = "en-US") {
  const listeners = new Map<string, Listener>();
  const timers = new Map<number, { callback: () => void; delay: number }>();
  let next = 0;
  const body = new Node_("body");
  const requests: string[] = [];
  const fetch = vi.fn(async (url: string) => {
    requests.push(url);
    const profile = profiles[decodeURIComponent(url.split("/").pop()!)];
    if (profile === undefined || typeof profile === "number") return { ok: false, status: profile ?? 404 };
    return { ok: true, json: async () => profile };
  });
  const document = {
    currentScript: { dataset: wording(language) },
    documentElement: { lang: language, clientWidth: 1000, clientHeight: 800 },
    body,
    addEventListener: (name: string, listener: Listener) => listeners.set(name, listener),
    createElement: (tag: string) => new Node_(tag),
    createElementNS: (_: string, tag: string) => new Node_(tag),
  };
  runInNewContext(script, {
    document,
    window: { config: { appSubUrl: "" }, scrollX: 0, scrollY: 100 },
    fetch,
    Intl,
    decodeURIComponent,
    encodeURIComponent,
    setTimeout: (callback: () => void, delay: number) => {
      timers.set(++next, { callback, delay });
      return next;
    },
    clearTimeout: (id: number) => timers.delete(id),
  });
  const link = (
    name: string,
    rect = { top: 400, bottom: 420, left: 50, width: 40, height: 20 },
    match = "a.author"
  ) => {
    const node = Object.assign(new Node_("a"), { rect, pathname: `/${name}` });
    return Object.assign(node, {
      closest: (selector: string) => (selector.split(/,\s*/).includes(match) ? node : null),
    });
  };
  const fire = (name: string, event: Record<string, unknown>) => listeners.get(name)!(event);
  const settle = () => new Promise(resolve => setTimeout(resolve, 0));
  const run = (delay?: number) => {
    for (const [id, timer] of [...timers])
      if (delay === undefined || timer.delay === delay) {
        timers.delete(id);
        timer.callback();
      }
  };
  const over = (target: unknown, pointerType = "mouse") => fire("pointerover", { target, pointerType });
  return { body, requests, timers, link, fire, settle, run, over, document };
}

const sam = {
  login: "sam",
  full_name: "Sam Chen",
  pronouns: "he/him",
  location: "Nuremberg",
  description: "Backend engineer",
  avatar_url: "http://x/avatar",
  followers_count: 3,
  following_count: 1,
};

describe("user hovercard", () => {
  it("opens after 400ms over a user link and shows the profile above the link", async () => {
    const f = fixture({ sam });
    const link = f.link("sam");
    f.over(link);
    expect([...f.timers.values()].map(timer => timer.delay)).toEqual([400]);
    f.run(400);
    await f.settle();
    const card = f.body.children[0] as Node_;
    expect(f.requests).toEqual(["/api/v1/users/sam"]);
    expect(card.className).toBe("theme-hovercard theme-user-hovercard");
    expect(card.attributes.get("role")).toBe("dialog");
    expect(card.text).toBe("samSam Chen· he/himBackend engineerNuremberg3 followers:other1 following:one");
    expect(card.find("theme-user-hovercard-login")?.href).toBe("/sam");
    expect(card.find("theme-user-hovercard-avatar")?.src).toBe("http://x/avatar");
    // Above the link (top 400, card 200 tall, 8px apart), in the page's coordinates (scrolled 100).
    expect([card.style.top, card.style.left]).toEqual(["292px", "50px"]);
  });

  it("opens the reaction list from the template on hover or focus without looking up profiles", () => {
    const f = fixture();
    const card = Object.assign(new Node_("div"), { popover: "manual", showPopover: vi.fn() });
    const cloneNode = vi.fn(() => card);
    const button = Object.assign(f.link("", undefined, "[data-reaction-users]"), {
      nextElementSibling: { content: { firstElementChild: { cloneNode } } },
      after: (child: Node_) => f.body.append(child),
    });
    button.setAttribute("data-reaction-users", "");
    f.over(button);
    expect(cloneNode).not.toHaveBeenCalled();
    f.run(400);
    expect(cloneNode).toHaveBeenCalledWith(true);
    expect(card.showPopover).toHaveBeenCalledOnce();
    expect(card.style.top).toBe("292px");
    f.fire("focusin", { target: card });
    expect(f.body.children).toEqual([card]);
    f.fire("keydown", { key: "Escape" });
    expect(f.body.children).toHaveLength(0);
    f.fire("focusin", { target: button });
    expect(card.showPopover).toHaveBeenCalledTimes(2);
    f.fire("click", { target: button });
    expect(f.body.children).toHaveLength(0);
    expect(f.requests).toEqual([]);
  });

  it("activates a reaction once per key press and leaves disabled reactions alone", () => {
    const f = fixture();
    const click = vi.fn();
    const preventDefault = vi.fn();
    const target = { click, matches: (selector: string) => selector === "[data-reaction-users]:not(.disabled)" };
    for (const key of ["Enter", " "]) {
      f.fire("keydown", { key, target, preventDefault });
      f.fire("keydown", { key, target, preventDefault, repeat: true });
      f.fire("keydown", { key, target: { click, matches: () => false }, preventDefault });
    }
    expect(click).toHaveBeenCalledTimes(2);
    expect(preventDefault).toHaveBeenCalledTimes(4);
  });

  it("opens on the plain author link in Forgejo's issue list wording", async () => {
    const f = fixture({ sam });
    const author = f.link("sam", undefined, ".issue-meta-event a");
    f.over(author);
    f.run(400);
    await f.settle();
    expect(f.requests).toEqual(["/api/v1/users/sam"]);
    expect(f.body.find("theme-user-hovercard-login")?.href).toBe("/sam");
    f.fire("keydown", { key: "Escape" });
    f.fire("focusin", { target: author });
    await f.settle();
    expect(f.body.find("theme-user-hovercard-login")?.href).toBe("/sam");
  });

  it("goes below the link when there is no room above, and stays inside the window", async () => {
    const f = fixture({ sam });
    const link = f.link("sam", { top: 50, bottom: 70, left: 900, width: 40, height: 20 });
    f.over(link);
    f.run(400);
    await f.settle();
    const card = f.body.children[0] as Node_;
    expect([card.style.top, card.style.left]).toEqual(["178px", "632px"]);
  });

  it("opens on focus at once, and closes on Escape or when the focus moves on", async () => {
    const f = fixture({ sam });
    const link = f.link("sam");
    f.fire("focusin", { target: link });
    await f.settle();
    expect(f.body.children).toHaveLength(1);
    f.fire("keydown", { key: "Escape" });
    expect(f.body.children).toHaveLength(0);
    f.fire("focusin", { target: link });
    await f.settle();
    f.fire("focusin", { target: { closest: () => null } });
    expect(f.body.children).toHaveLength(0);
  });

  it("closes 200ms after the pointer leaves, unless it reaches the card", async () => {
    const f = fixture({ sam });
    const link = f.link("sam");
    f.over(link);
    f.run(400);
    await f.settle();
    const card = f.body.children[0] as Node_;
    f.over({ closest: () => null });
    expect([...f.timers.values()].map(timer => timer.delay)).toEqual([200]);
    f.over(card);
    expect(f.timers.size).toBe(0);
    f.over({ closest: () => null });
    f.run(200);
    expect(f.body.children).toHaveLength(0);
  });

  it("moves the card between the avatar and the name of one user, and replaces it for another", async () => {
    const f = fixture({ sam, alex: { ...sam, login: "alex", full_name: "Alex" } });
    const avatar = f.link("sam");
    const name = f.link("sam", { top: 600, bottom: 620, left: 120, width: 40, height: 20 });
    f.over(avatar);
    f.run(400);
    await f.settle();
    const card = f.body.children[0] as Node_;
    f.over(name);
    // At once, without a second card or a second request.
    expect(f.timers.size).toBe(0);
    expect(f.body.children).toEqual([card]);
    expect(card.style.top).toBe("492px");
    expect(card.style.left).toBe("120px");
    expect(f.requests).toEqual(["/api/v1/users/sam"]);
    f.over(f.link("alex"));
    f.run(400);
    await f.settle();
    expect(f.body.children).toHaveLength(1);
    expect(f.body.children[0]).not.toBe(card);
    expect((f.body.children[0] as Node_).text).toContain("Alex");
  });

  it("shows no card for a profile that cannot be read, and asks once", async () => {
    const f = fixture({ ghost: 404 });
    const link = f.link("ghost");
    for (let time = 0; time < 2; time++) {
      f.fire("focusin", { target: link });
      await f.settle();
      f.fire("keydown", { key: "Escape" });
    }
    expect(f.body.children).toHaveLength(0);
    expect(f.requests).toEqual(["/api/v1/users/ghost"]);
  });

  it("leaves out what the profile does not have", async () => {
    const f = fixture({
      casey: { login: "casey", full_name: "", pronouns: "", location: "", description: "", avatar_url: "a" },
    });
    const link = f.link("casey");
    f.fire("focusin", { target: link });
    await f.settle();
    const card = f.body.children[0] as Node_;
    expect(card.text).toBe("casey0 followers:other0 following:other");
    expect(card.find("theme-user-hovercard-location")).toBeUndefined();
    expect(card.find("theme-user-hovercard-bio")).toBeUndefined();
  });

  it("ignores touch, and links that are not a user's path", async () => {
    const f = fixture({ sam });
    f.over(f.link("sam"), "touch");
    expect(f.timers.size).toBe(0);
    f.fire("focusin", { target: Object.assign(f.link("sam"), { pathname: "/acme/webapp" }) });
    await f.settle();
    expect(f.requests).toEqual([]);
  });

  it("words the counts with the plural form of every category of the page's language", async () => {
    for (const language of ["en", "fr", "ja", "ru", "pl", "cs", "sk", "ar", "lv", "sl"]) {
      const rules = new Intl.PluralRules(language);
      const format = new Intl.NumberFormat(language);
      for (const count of [0, 1, 2, 3, 4, 5, 10, 11, 12, 21, 22, 25, 99, 100, 101, 102, 1000, 1000000, 2000000]) {
        const f = fixture({ sam: { ...sam, followers_count: count, following_count: count } }, language);
        f.fire("focusin", { target: f.link("sam") });
        await f.settle();
        const form = rules.select(count);
        expect((f.body.children[0] as Node_).text, `${language} ${count}`).toContain(
          `${format.format(count)} followers:${form}${format.format(count)} following:${form}`
        );
      }
    }
  });
});
