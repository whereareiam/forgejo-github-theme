import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";

const script = readFileSync(new URL("../public/assets/js/notification-filter.js", import.meta.url), "utf8");

function inbox(...titles: string[]) {
  const rows = titles.map(textContent => ({ hidden: false, querySelector: () => ({ textContent }) }));
  const input = { id: "notification-filter", value: "", closest: () => page };
  const empty = { hidden: true };
  const all = { hidden: false };
  const page = {
    id: "notification_div",
    querySelector: (selector: string) => {
      if (selector === "#notification-filter") return input;
      if (selector === "[data-notifications-all]") return all;
      if (selector === ".notification-no-matches") return empty;
      throw new Error(selector);
    },
    querySelectorAll: () => rows,
  };
  return { page, rows, input, empty, all };
}

it("filters the current page by title, repository and number across Forgejo inbox replacements", () => {
  const first = inbox("acme/webapp #12 Fix search", "acme/docs #12 Fix docs");
  let type!: (event: { target: typeof first.input }) => void;
  let replace!: (records: { addedNodes: (typeof first.page)[] }[]) => void;
  const parentElement = { addEventListener: (_: string, handler: typeof type) => (type = handler) };
  runInNewContext(script, {
    document: { getElementById: () => ({ parentElement }) },
    MutationObserver: class {
      constructor(handler: typeof replace) {
        replace = handler;
      }
      observe() {}
    },
  });
  first.input.value = "WEBAPP  #12 search";
  type({ target: first.input });
  expect(first.rows.map(row => row.hidden)).toEqual([false, true]);
  expect(first.all.hidden).toBe(true);
  const next = inbox("acme/docs #12 Fix docs");
  replace([{ addedNodes: [next.page] }]);
  expect(next.input.value).toBe(first.input.value);
  expect(next.empty.hidden).toBe(false);
  expect(next.all.hidden).toBe(true);
  next.input.value = "";
  type({ target: next.input });
  expect(next.rows[0].hidden).toBe(false);
  expect(next.empty.hidden).toBe(true);
  expect(next.all.hidden).toBe(false);
});

it("preserves Forgejo's notification routes and status actions", () => {
  const template = (name: string) =>
    readFileSync(new URL(`../templates/user/notification/${name}.tmpl`, import.meta.url), "utf8");
  const list = template("notification_div");
  for (const status of ["read", "unread", "pinned"]) expect(list).toContain(`"Status" "${status}"`);
  for (const status of ["read", "unread"]) expect(list).toContain(`/notifications?q=${status}`);
  expect(list).toContain('/notifications/purge" method="post"');
  expect(list).toContain('href="{{.Link ctx}}"');
  const action = template("action");
  expect(action).toContain('/notifications/status" method="post"');
  for (const name of ["notification_id", "page", "status"]) expect(action).toContain(`name="${name}"`);
  expect(action).toContain('aria-label="{{.Label}}"');
});
