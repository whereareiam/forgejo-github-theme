import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const script = readFileSync(new URL("../public/assets/js/actions-run.js", import.meta.url), "utf8");

type Fake = {
  className: string;
  textContent: string;
  hidden?: boolean;
  children: Fake[];
  [key: string]: unknown;
};

// Elements the script builds: enough of the DOM to assemble the run overview and find its parts again.
function created(): Fake {
  const node: Fake = {
    className: "",
    textContent: "",
    children: [],
    dataset: {},
    classList: { add: () => {}, toggle: () => {}, remove: () => {} },
    setAttribute: () => {},
    addEventListener: () => {},
    append: (...nodes: Fake[]) => {
      for (const child of nodes) child.parent = node;
      node.children.push(...nodes);
    },
    appendChild: (child: Fake) => (node.children.push(child), child),
    remove: () => {
      const parent = node.parent as Fake | undefined;
      if (parent) parent.children = parent.children.filter(child => child !== node);
    },
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  return node;
}

const find = (node: Fake, className: string): Fake[] => [
  ...(node.className === className ? [node] : []),
  ...node.children.flatMap(child => find(child, className)),
];

function job(index: number, duration: string, status = "octicon-meter") {
  const state = { duration, status };
  return {
    state,
    element: {
      href: `https://forgejo.test/acme/webapp/actions/runs/7/jobs/${index}`,
      querySelector: (selector: string) =>
        selector === ".job-brief-name"
          ? { textContent: ` job-${index} ` }
          : selector === ".step-summary-duration"
            ? { textContent: state.duration }
            : selector === "svg"
              ? { getAttribute: () => state.status }
              : null,
    },
  };
}

// An item of Forgejo's artifact list: a download link and, for those who may delete, a delete button; an expired one is
// only its name.
function artifact(
  name: string,
  { expired = false, removable = !expired }: { expired?: boolean; removable?: boolean } = {}
) {
  const remove = { click: vi.fn() };
  const link = expired
    ? null
    : {
        textContent: ` ${name} `,
        getAttribute: (attribute: string) =>
          attribute === "href" ? `/acme/webapp/actions/runs/70/artifacts/${name}` : "_blank",
      };
  return {
    remove,
    element: {
      textContent: ` ${name} `,
      querySelector: (selector: string) =>
        selector === ".job-artifacts-link" ? link : selector === ".job-artifacts-delete" && removable ? remove : null,
    },
  };
}

function fixture() {
  const jobs = [job(0, "12s"), job(1, "3s")];
  const artifacts = [artifact("bundle-report", { expired: true }), artifact("webapp")];
  const lines = [{ textContent: "Compiling app" }, { textContent: "error: missing semicolon" }] as Fake[];
  const result = { textContent: "" };
  const input = { value: "", closest: () => ({ querySelector: () => result }) };
  const right = {
    querySelector: (selector: string) =>
      selector === ".job-info-header-right"
        ? { querySelector: () => ({}) }
        : selector === ".actions-log-search input"
          ? input
          : null,
    querySelectorAll: vi.fn(() => lines),
  };
  const body = created();
  body.querySelector = () => body.children[0] ?? null;
  const header = {
    querySelector: (selector: string) =>
      selector === ".actions-run-back" ? {} : selector.endsWith("> span") ? { getAttribute: () => "Running" } : null,
  };
  const sidebar = {
    querySelector: () => ({ setAttribute: () => {} }),
    querySelectorAll: (selector: string) =>
      selector === ".job-brief-item"
        ? jobs.map(item => item.element)
        : selector === ".job-artifacts-item"
          ? artifacts.map(item => item.element)
          : [],
  };
  const parts: Record<string, unknown> = {
    ".action-view-header": header,
    ".action-view-left": sidebar,
    ".action-view-right": right,
    ".action-view-body": body,
  };
  const run = {
    link: "/acme/webapp/actions/runs/7",
    status: "running",
    commit: { pusher: { displayName: "Ada", link: "/ada" }, shortSHA: "abcdef1", link: "/c", branch: null },
  };
  const mount = {
    dataset: {
      initialPostResponse: JSON.stringify({ state: { run } }),
      workflowSourceUrl: "/acme/webapp/src/branch/main/.forgejo/workflows/ci.yml",
      workflowName: "ci.yml",
      actionsUrl: "/acme/webapp/actions",
      runIndex: "7",
      initialArtifactsResponse: JSON.stringify({
        artifacts: [
          { name: "bundle-report", size: 44, status: "expired" },
          { name: "webapp", size: 3_974_103, status: "completed" },
        ],
      }),
    },
    querySelector: (selector: string) => parts[selector] ?? null,
    querySelectorAll: (selector: string) =>
      selector === ".job-artifacts-item" ? artifacts.map(item => item.element) : [],
    addEventListener: (name: string, listener: (event: unknown) => void) => clicks.set(name, listener),
  };
  const clicks = new Map<string, (event: unknown) => void>();
  const fetch = vi.fn((_url: string) => new Promise(() => {}));
  const page = { parentElement: {}, classList: { toggle: () => {} } };
  const listeners = new Map<string, (event: unknown) => void>();
  const frames: (() => void)[] = [];
  const resizeObservers: { disconnect: () => void }[] = [];
  let mutated = () => {};
  runInNewContext(script, {
    location: { hash: "", pathname: "/acme/webapp/actions/runs/7/jobs/0" },
    fetch,
    document: {
      querySelector: (selector: string) =>
        selector === "#repo-action-view"
          ? mount
          : selector === ".github-actions-run"
            ? page
            : selector === ".action-view-right"
              ? right
              : null,
      createElement: created,
      createElementNS: created,
      addEventListener: (name: string, listener: (event: unknown) => void) => listeners.set(name, listener),
    },
    window: {
      addEventListener: () => {},
      themeActionsArtifacts: { formatSize: (bytes: number) => `${bytes} B` },
    },
    requestAnimationFrame: (callback: () => void) => frames.push(callback),
    MutationObserver: class {
      constructor(callback: () => void) {
        mutated = callback;
      }
      observe() {}
    },
    ResizeObserver: class {
      disconnect = vi.fn();
      constructor() {
        resizeObservers.push(this);
      }
      observe() {}
    },
  });
  const flush = () => frames.splice(0).forEach(frame => frame());
  const search = (value: string) => {
    input.value = value;
    listeners.get("input")?.({ target: { matches: () => true } });
  };
  const click = (target: unknown) => clicks.get("click")?.({ target, button: 0 });
  return {
    jobs,
    artifacts,
    fetch,
    click,
    lines,
    result,
    right,
    body,
    mutated: () => mutated(),
    flush,
    frames,
    resizeObservers,
    search,
  };
}

describe("Actions run page", () => {
  it("renders once a frame however many mutations a poll causes", () => {
    const f = fixture();
    const overview = f.body.children[0];
    f.mutated();
    f.mutated();
    f.mutated();
    expect(f.frames).toHaveLength(1);
    f.flush();
    expect(f.body.children[0]).toBe(overview);
  });

  it("updates ticking durations in place and rebuilds the graph only when a job changes state", () => {
    const f = fixture();
    const overview = f.body.children[0];
    f.jobs[0].state.duration = "13s";
    f.mutated();
    f.flush();
    expect(f.body.children[0]).toBe(overview);
    expect(find(overview, "actions-job-duration").map(node => node.textContent)).toEqual(["13s", "3s"]);
    expect(f.resizeObservers).toHaveLength(1);

    f.jobs[1].state.status = "octicon-check-circle-fill";
    f.mutated();
    f.flush();
    expect(f.body.children[0]).not.toBe(overview);
    expect(f.resizeObservers).toHaveLength(2);
    expect(f.resizeObservers[0].disconnect).toHaveBeenCalledOnce();
  });

  it("leaves the log lines alone until there is a query, and shows them all again once it is cleared", () => {
    const f = fixture();
    f.mutated();
    f.flush();
    expect(f.right.querySelectorAll).not.toHaveBeenCalled();
    f.search("error");
    expect(f.lines.map(line => line.hidden)).toEqual([true, false]);
    expect(f.result.textContent).toBe("1 match");
    f.search("");
    expect(f.lines.map(line => line.hidden)).toEqual([false, false]);
    expect(f.result.textContent).toBe("");
    f.right.querySelectorAll.mockClear();
    f.mutated();
    f.flush();
    expect(f.right.querySelectorAll).not.toHaveBeenCalled();
  });

  it("lists Forgejo's artifacts with the page's sizes, and only the downloadable ones get a link and a delete button", () => {
    const f = fixture();
    const rows = find(f.body.children[0], "actions-artifact-name");
    expect(rows.map(name => name.children.at(-1)?.textContent)).toEqual(["bundle-report", "webapp"]);
    expect(rows.map(name => name.children.at(-1)?.href)).toEqual([
      undefined,
      "/acme/webapp/actions/runs/70/artifacts/webapp",
    ]);
    expect(find(f.body.children[0], "actions-artifact-remove").map(button => button.dataset)).toEqual([
      { artifact: "webapp" },
    ]);
    const table = find(f.body.children[0], "actions-artifacts-table")[0];
    const sizes = table.children[1].children.map(row => row.children[1].textContent);
    expect(sizes).toEqual(["44 B", "3974103 B"]);
    expect(f.fetch).not.toHaveBeenCalledWith("/acme/webapp/actions/runs/7/artifacts");
  });

  it("deletes through Forgejo's own button and follows its list once it changes", () => {
    const f = fixture();
    const [button] = find(f.body.children[0], "actions-artifact-remove");
    f.click({ closest: (selector: string) => (selector === ".actions-artifact-remove" ? button : null) });
    expect(f.artifacts[1].remove.click).toHaveBeenCalledOnce();

    f.artifacts.splice(1, 1);
    f.mutated();
    f.flush();
    expect(find(f.body.children[0], "actions-artifact-name")).toHaveLength(1);
    f.artifacts.splice(0, 1);
    f.mutated();
    f.flush();
    expect(find(f.body.children[0], "actions-artifacts")).toEqual([]);
  });

  it("asks Forgejo's artifacts response for the size of an artifact uploaded after the page loaded, once", () => {
    const f = fixture();
    f.artifacts.push(artifact("coverage"));
    f.mutated();
    f.flush();
    f.mutated();
    f.flush();
    const requests = f.fetch.mock.calls.filter(([url]) => url === "/acme/webapp/actions/runs/7/artifacts");
    expect(requests).toHaveLength(1);
  });
});
