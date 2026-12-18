import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { parseHTML } from "linkedom";
import { expect, it } from "vitest";

const script = readFileSync(new URL("./issue-timeline.js", import.meta.url), "utf8");
const template = readFileSync(new URL("./issue-timeline.tmpl", import.meta.url), "utf8");
const categories = ["comment", "status", "metadata", "relationships", "references", "moderation"];
const filters = categories.map(value => `<input name="activity" type="checkbox" value="${value}" checked>`).join("");
const sort = `<details class="issue-sort"><summary aria-label="Sort"></summary>
  <label><input value="newest"><svg></svg><span>Newest</span></label>
  <label><input value="oldest" checked><svg></svg><span>Oldest</span></label></details>`;
const controls = template
  .split('{{define "components/repository/issue-timeline/sort"}}')[0]
  .replace(/{{template "components\/repository\/issue-timeline\/sort".*?}}/g, sort)
  .replace(/{{template "components\/common\/dropdown\/dropdown".*?}}/g, filters)
  .replace(/{{ctx.Locale.Tr "repo.issues.(add|remove)_labels".*?}}/g, '<span class="labels-list"></span><time></time>')
  .replace(/{{.*?}}/g, "");
const comment = (id: number, content = "Comment " + id) =>
  `<div class="timeline-item comment" id="c${id}"><div class="comment-header-left"><span class="text">Sam <a href="#c${id}"><relative-time>today</relative-time></a></span></div><div class="comment-body"><div class="render-content" id="body-${id}">${content}</div></div></div>`;
const reference = (id: number, issue: number) =>
  `<div class="timeline-item event" data-timeline-kind="reference" id="r${id}"><span class="text muted-links"><a class="author" href="/sam">Sam</a><relative-time datetime="2026-01-01T10:00:00Z">today</relative-time></span><div class="detail"><a href="/acme/app/issues/${issue}"><span class="issue-reference-state" aria-label="Open"><svg></svg></span>Issue ${issue}</a></div></div>`;
const event = (id: number, kind: string) =>
  `<div class="timeline-item event" data-timeline-kind="${kind}" id="event-${id}"><span class="text muted-links">event ${id}</span></div>`;

function fixture(rows: string, hash = "") {
  const { window, document } = parseHTML(
    `<html><body><span class="issue-closing-pulls" hidden></span><span class="issue-closing-pulls" hidden></span><main><div class="timeline-item comment first" id="issue"></div>${controls}${rows}<div id="insert-timeline"></div><div class="comment form" id="composer"></div></main></body></html>`
  );
  const find = (selector: string) => document.querySelector(selector)!;
  const dialog = find("dialog");
  Object.assign(window, { matchMedia: () => ({ matches: false, addEventListener() {} }) });
  Object.assign(dialog, {
    show: () => dialog.setAttribute("open", ""),

    showModal: () => dialog.setAttribute("open", ""),
    close: () => dialog.removeAttribute("open"),
  });
  Object.defineProperty(dialog, "open", { get: () => dialog.hasAttribute("open") });
  const inputs = [...document.querySelectorAll('input[name="activity"]')];
  for (const input of inputs) Object.assign(input, { checked: true });
  const target = document.getElementById(hash.slice(1));
  if (target) target.scrollIntoView = () => {};
  runInNewContext(script, {
    document,
    window,
    location: { hash },
    MutationObserver: window.MutationObserver,
    ResizeObserver: class {
      observe() {}
      unobserve() {}
    },
  });
  const ids = () => [...document.querySelectorAll("main > [id]:not(dialog)")].map(el => el.id);
  const order = (value: string, panel = false) => {
    const input = find((panel ? "dialog" : ".theme-issue-timeline") + ' .issue-sort input[value="' + value + '"]');
    input.dispatchEvent(new window.Event("change", { bubbles: true }));
  };
  return { document, find, ids, order, inputs };
}

it("starts oldest first without a preview prompt and moves the original editor with the selected order", () => {
  const { find, ids, order, document } = fixture(comment(1) + comment(2));
  expect(document.querySelector("[data-enable], [data-disable]")).toBeNull();
  expect(find("main").hasAttribute("data-focused-timeline")).toBe(true);
  expect(ids()).toEqual(["issue", "c1", "c2", "insert-timeline", "composer"]);
  const editor = find("#composer");
  const first = find("#c1");
  order("newest");
  expect(ids()).toEqual(["issue", "composer", "c2", "c1", "insert-timeline"]);
  expect(find(".issue-sort summary").getAttribute("aria-label")).toContain("Newest");
  order("oldest");
  expect(ids()).toEqual(["issue", "c1", "c2", "insert-timeline", "composer"]);
  expect(find("#composer")).toBe(editor);
  expect(find("#c1")).toBe(first);
});

it("keeps all entries in long conversations and puts new comments first until the reader reverses the order", async () => {
  const { find, ids, order } = fixture(Array.from({ length: 151 }, (_, i) => comment(i + 1)).join(""));
  expect(ids()).toHaveLength(154);
  order("newest");
  expect(ids()[2]).toBe("c151");
  find("#insert-timeline").insertAdjacentHTML("beforebegin", comment(152));
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(ids().slice(0, 4)).toEqual(["issue", "composer", "c152", "c151"]);
  order("oldest");
  expect(ids().slice(-3)).toEqual(["c152", "insert-timeline", "composer"]);
  expect(ids()[1]).toBe("c1");
});

it("shows one status icon per active source and groups only consecutive mentions", () => {
  const { find, document } = fixture(
    reference(1, 7) +
      reference(2, 7) +
      comment(3) +
      reference(4, 8) +
      reference(5, 9).replace("<span", "<del></del><span")
  );
  expect(find("#r2").dataset.grouped).toBe("reference");
  expect(find("#r4").hasAttribute("data-grouped")).toBe(false);
  expect([...document.querySelectorAll(".issue-mentions a")].map(a => a.textContent)).toEqual(["Issue 8", "Issue 7"]);
  expect(document.querySelectorAll(".issue-mentions .issue-reference-state svg")).toHaveLength(2);
});

it("keeps additions and removals separate when grouping label changes", () => {
  const label = (n: number, action: string) =>
    `<div class="timeline-item event" id="r${n}" data-timeline-kind="label" data-label-action="${action}">
      <span class="text muted-links"><a class="author" href="/sam">Sam</a>
        <span class="labels-list"><a href="?labels=${n}">Label ${n}</a></span>
        <relative-time datetime="2026-01-01T10:00:00Z">today</relative-time>
      </span></div>`;
  const { find, order } = fixture(
    label(1, "added") + label(2, "added") + label(3, "removed") + label(4, "removed").replace("/sam", "/alex")
  );
  order("newest");
  expect(find("#r1").dataset.grouped).toBe("added");
  expect(find("#r2 .issue-label-batch .labels-list").textContent.trim()).toBe("Label 2 Label 1");
  order("oldest");
  expect(find("#r1 .issue-label-batch .labels-list").textContent.trim()).toBe("Label 1 Label 2");
  expect(find("#r2").dataset.grouped).toBe("added");
  for (const id of [1, 3, 4]) expect(find("#r" + id).hasAttribute("data-grouped")).toBe(false);
});

it("reveals event permalinks and sorts Activity independently without duplicate IDs or timestamps", () => {
  const { find, document, ids, order } = fixture(
    comment(1) +
      '<div class="timeline-item event" id="event" data-timeline-kind="activity"><span class="text muted-links" id="when">renamed</span></div>',
    "#when"
  );
  expect(find("#event").hasAttribute("data-revealed")).toBe(true);
  find("[data-activity]").click();
  expect(find("dialog ol").textContent.trim()).toBe("Sam todayComment 1renamed");
  expect(document.querySelectorAll("#when")).toHaveLength(1);
  order("newest", true);
  expect(find("dialog ol").textContent.trim()).toMatch(/^renamed/);
  expect(find("dialog li a").getAttribute("href")).toBe("#c1");
  expect(ids()).toEqual(["issue", "c1", "event", "insert-timeline", "composer"]);
  find("[data-fold]").click();
  expect(find("dialog ol details").open).toBe(true);
  find("[data-fold]").click();
  expect(find("dialog ol details").open).toBe(false);
});

it("combines all six filters while keeping the main timeline intact", () => {
  const { find, document, ids, inputs } = fixture(
    comment(1) +
      reference(2, 7) +
      event(3, "status") +
      event(4, "label") +
      event(5, "relationships") +
      event(6, "moderation")
  );
  const original = ids();
  find("[data-activity]").click();
  for (const [index, input] of inputs.entries()) {
    Object.assign(input, { checked: false });
    input.dispatchEvent(new document.defaultView.Event("change", { bubbles: true }));
    expect(document.querySelectorAll("dialog ol li")).toHaveLength(5 - index);
  }
  expect(find("dialog p").hidden).toBe(false);
  expect(ids()).toEqual(original);
});

it("disables empty history actions", () => {
  expect(fixture("").find("[data-activity]").disabled).toBe(true);
});

it("expands code blocks independently of one another and of the surrounding prose", () => {
  const { find } = fixture(comment(1, "<pre>first</pre><p>text</p><pre>second</pre>"));
  const first = find("#body-1-code-0");
  const button = find('[aria-controls="body-1-code-0"]');
  button.click();
  expect(first.classList.contains("issue-preview-collapsed")).toBe(false);
  expect(find("#body-1-code-1").classList.contains("issue-preview-collapsed")).toBe(true);
  expect(find("#body-1").classList.contains("issue-preview-collapsed")).toBe(true);
  button.click();
  expect(first.classList.contains("issue-preview-collapsed")).toBe(true);
  expect(first.textContent).toBe("first");
});

it("preserves Markdown and links in Activity without duplicating editable controls or IDs", () => {
  const { find, document } = fixture(
    comment(1, '<pre id="snippet"><code>code</code></pre><a href="/docs">Docs</a><input type="checkbox" name="task">')
  );
  find("[data-activity]").click();
  expect(find("dialog pre code").textContent).toBe("code");
  expect(find('dialog a[href="/docs"]').textContent).toBe("Docs");
  expect(document.querySelectorAll("#snippet")).toHaveLength(1);
  expect(document.querySelector("dialog ol [id], dialog ol button, dialog ol input[name]")).toBeNull();
  expect(find("dialog ol input").disabled).toBe(true);
  expect(find("[data-activity]").getAttribute("aria-expanded")).toBe("true");
  find("[data-activity]").click();
  expect(find("dialog").hasAttribute("open")).toBe(false);
});

function pull(id: number, number: number, action: string, state: string, repo = "acme/app") {
  const name = (repo === "acme/app" ? "" : repo) + "#" + number;
  return reference(id, number)
    .replace('data-timeline-kind="reference"', 'data-timeline-kind="reference" data-pull-action="' + action + '"')
    .replace("/acme/app/issues/", "/" + repo + "/pulls/")
    .replace(
      'aria-label="Open"',
      'aria-label="' + state + '"' + (state === "Closed" ? "" : ' data-pull-label="' + name + '"')
    )
    .replace("Issue " + number, "<b>Fix bug</b> " + name);
}

it("shares active closing PRs between headers, keeping mentions and unmerged closures in the timeline", () => {
  const { document, order } = fixture(
    pull(1, 7, "close", "Open") +
      pull(2, 7, "close", "Open") +
      pull(3, 8, "close", "Draft") +
      pull(4, 7, "close", "Merged", "other/repo") +
      pull(5, 9, "close", "Closed") +
      pull(6, 10, "", "Open") +
      pull(7, 7, "", "Open") +
      reference(8, 11)
  );
  for (const direction of ["newest", "oldest"]) {
    order(direction);
    const headers = document.querySelectorAll(".issue-closing-pulls");
    expect(headers).toHaveLength(2);
    for (const header of headers) {
      expect(header.hidden).toBe(false);
      expect(
        [...header.querySelectorAll("a")].map(link => [
          link.textContent,
          link.getAttribute("href"),
          link.querySelector(".issue-reference-state")?.getAttribute("aria-label"),
        ])
      ).toEqual([
        ["other/repo#7", "/other/repo/pulls/7", "Merged"],
        ["#8", "/acme/app/pulls/8", "Draft"],
        ["#7", "/acme/app/pulls/7", "Open"],
      ]);
    }
    expect(document.querySelectorAll(".issue-mentions a")).toHaveLength(6);
  }
});

it("uses the last effective close or reopen action even after a live update", async () => {
  const { document, find } = fixture(
    pull(1, 7, "close", "Open") +
      pull(2, 7, "reopen", "Open") +
      pull(3, 8, "close", "Open").replace("<span", "<del></del><span")
  );
  expect(document.querySelectorAll(".issue-closing-pulls[hidden]")).toHaveLength(2);
  find("#insert-timeline").insertAdjacentHTML("beforebegin", pull(4, 7, "close", "Open"));
  await new Promise(resolve => setTimeout(resolve, 0));
  expect([...document.querySelectorAll(".issue-closing-pulls a")].map(a => a.textContent)).toEqual(["#7", "#7"]);
});
