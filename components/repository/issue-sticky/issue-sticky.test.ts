import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const script = read("./issue-sticky.js");
const css = read("./issue-sticky.css");
const template = read("./issue-sticky.tmpl");
const anchorTemplate = read("./anchor.tmpl");
const templates = "../../../templates/";

type Entry = { isIntersecting: boolean; boundingClientRect: { top: number } };

/** Runs the script on a page with the anchor and the given bars, and returns the observer's callback. */
function run({ anchor = true, bars = 2, observer = true } = {}) {
  const elements = Array.from({ length: bars }, () => ({ hidden: true }));
  const observed: unknown[] = [];
  let report: ((entries: Entry[]) => void) | undefined;
  const anchorElement = {};
  const listeners: string[] = [];
  const context: Record<string, unknown> = {
    document: {
      querySelector: (selector: string) =>
        selector === "[data-theme-issue-sticky-anchor]" && anchor ? anchorElement : null,
      querySelectorAll: (selector: string) => (selector === "[data-theme-issue-sticky]" ? elements : []),
      addEventListener: (name: string) => listeners.push(name),
    },
    addEventListener: (name: string) => listeners.push(name),
  };
  if (observer)
    context.IntersectionObserver = class {
      constructor(callback: (entries: Entry[]) => void) {
        report = callback;
      }
      observe(target: unknown) {
        observed.push(target);
      }
    };
  runInNewContext(script, context);
  const at = (isIntersecting: boolean, top: number) => report?.([{ isIntersecting, boundingClientRect: { top } }]);
  return { elements, observed, anchorElement, listeners, at, report: () => report };
}

describe("issue sticky header", () => {
  it("shows every bar once the end of the header is above the window and hides them when it comes back", () => {
    const page = run();
    expect(page.observed).toEqual([page.anchorElement]);
    page.at(true, 240);
    expect(page.elements.map(bar => bar.hidden)).toEqual([true, true]);
    page.at(false, -1);
    expect(page.elements.map(bar => bar.hidden)).toEqual([false, false]);
    page.at(true, 0);
    expect(page.elements.map(bar => bar.hidden)).toEqual([true, true]);
  });

  it("keeps the bars hidden while the header's end is still below the window", () => {
    const page = run();
    page.at(false, 900);
    expect(page.elements.every(bar => bar.hidden)).toBe(true);
  });

  it("watches only the crossing, with no scroll or resize handlers", () => {
    expect(run().listeners).toEqual([]);
    expect(script).not.toMatch(/addEventListener|requestAnimationFrame|setInterval|setTimeout/);
  });

  it("leaves pages without the header, the bar or an IntersectionObserver alone", () => {
    expect(run({ anchor: false }).report()).toBeUndefined();
    expect(run({ bars: 0 }).report()).toBeUndefined();
    expect(() => run({ observer: false })).not.toThrow();
  });

  it("is hidden until the script shows it, and is no heading or landmark of its own", () => {
    expect(template).toMatch(/<div class="theme-issue-sticky [^"]*" data-theme-issue-sticky hidden>/);
    expect(template).not.toMatch(/<h[1-6]|role=|<nav|<header|<section|<aside/);
    expect(anchorTemplate).toContain('<div class="theme-issue-sticky-anchor" data-theme-issue-sticky-anchor></div>');
    expect(template).toContain('{{if not .Inline}}{{template "components/repository/issue-sticky/anchor"}}{{end}}');
  });

  it("repeats the header's state and title, which leads back to the top, and its number", () => {
    expect(template).toContain('{{template "repo/issue/view_title_state" .Data}}');
    expect(template).toContain(
      '<a class="theme-issue-sticky-link" href="#top">{{RenderRefIssueTitle ctx .Data.Issue.Title}}</a>'
    );
    expect(template).toContain('<span class="theme-issue-sticky-index">#{{.Data.Issue.Index}}</span>');
  });

  it("shares the issue's closing pull requests beside the main state and below the sticky title", () => {
    const title = read(templates + "repo/issue/view_title.tmpl");
    const pulls = '{{template "components/repository/issue-timeline/closing-pulls"}}';
    expect(title).toContain("{{if not .Issue.IsPull}}" + pulls + "{{end}}");
    expect(template).toMatch(
      /{{if not \.Data\.Issue\.IsPull}}\s*{{template "components\/repository\/issue-timeline\/closing-pulls"}}/
    );
    expect(template.indexOf(pulls)).toBeGreaterThan(template.indexOf("theme-issue-sticky-index"));
  });

  it("adds a pull request's branches under ids of its own, and an issue's Copy link button", () => {
    expect(template).toContain('{{template "repo/issue/view_title_pull" dict "Data" .Data "Sticky" true}}');
    expect(template).toMatch(
      /\{\{if not \.Data\.Issue\.IsPull\}\}\s*<button type="button" class="theme-icon-button theme-issue-sticky-copy" data-clipboard-text-type="url" data-clipboard-text="\{\{\.Data\.Issue\.Link\}\}" aria-label="\{\{ctx\.Locale\.Tr "repo\.issues\.context\.copy_link"\}\}"/
    );
    const pull = read(`${templates}repo/issue/view_title_pull.tmpl`);
    expect(pull).toMatch(
      /\{\{if \.Sticky\}\}\s*\{\{\$descID = "theme-issue-sticky-pull-desc"\}\}\s*\{\{\$targetID = "theme-issue-sticky-branch-target"\}\}/
    );
    expect(pull).toContain('class="theme-icon-button theme-icon-button-small" aria-label="%s"');
  });

  it("is placed after the header on the conversation and commits, and joins the diff toolbar on Files changed", () => {
    const bar = '{{template "components/repository/issue-sticky/issue-sticky" dict "Data" .}}';
    const view = read(`${templates}repo/issue/view.tmpl`);
    expect(view.indexOf(bar)).toBeGreaterThan(view.indexOf('{{template "repo/pulls/tab_menu" .}}'));
    expect(view.indexOf(bar)).toBeLessThan(view.indexOf('{{template "repo/issue/view_content" .}}'));
    const commits = read(`${templates}repo/pulls/commits.tmpl`);
    expect(commits).toContain(`{{template "repo/pulls/tab_menu" .}}\n\t\t${bar}`);
    const files = read(`${templates}repo/pulls/files.tmpl`);
    expect(files).toContain(
      '{{template "repo/pulls/tab_menu" .}}\n\t\t{{template "components/repository/issue-sticky/anchor"}}'
    );
    const box = read(`${templates}repo/diff/box.tmpl`);
    expect(box).toMatch(
      /<div class="diff-content-controls-left">\s*\{\{if \.PageIsPullFiles\}\}[^]*?\{\{template "components\/repository\/issue-sticky\/issue-sticky" dict "Data" \. "Inline" true\}\}/
    );
  });

  it("shares the title row's state label and branches instead of copying them", () => {
    const title = read(`${templates}repo/issue/view_title.tmpl`);
    expect(title).toContain('{{template "repo/issue/view_title_state" .}}');
    expect(title).toContain('{{template "repo/issue/view_title_pull" dict "Data" .}}');
    expect(title).not.toContain("issue-state-label");
    expect(title).not.toContain("pulls.title.wants_to_merge");
  });

  it("appears without motion and sits between the page's sticky parts and its popovers", () => {
    expect(css).not.toMatch(/(transition|animation)[\w-]*:|!important/);
    expect(css).toMatch(/\.theme-issue-sticky\[hidden\] \{\s*display: none;/);
    const bar = css.slice(css.indexOf(".theme-issue-sticky-bar {"));
    expect(bar).toMatch(/^\.theme-issue-sticky-bar \{[^}]*position: fixed;[^}]*z-index: 30;/);
    expect(css).toMatch(
      /\.page-content\.github-conversation :target \{\s*scroll-margin-top: calc\(var\(--issue-sticky-height\) \+ 16px\);/
    );
    expect(css).toMatch(/@media \(max-width: 1011\.98px\) \{\s*\.theme-issue-sticky-inline \{\s*display: none;/);
  });

  it("keeps an issue's sidebar in view 16px below the bar, except on phones and pull requests, as GitHub does", () => {
    const page = read(`${templates}../styles/pages/issue-conversation.css`);
    expect(page).toMatch(
      /&\.github-issue-conversation \.issue-content-right \{\s*position: sticky;\s*top: calc\(var\(--issue-sticky-height\) \+ 16px\);\s*align-self: start;/
    );
    const phone = page.slice(page.indexOf("@media (max-width: 767.98px)"));
    expect(phone).toMatch(/&\.github-issue-conversation \.issue-content-right \{\s*position: static;/);
    expect(page).not.toMatch(/github-pull-review[^{]*\.issue-content-right \{\s*position: sticky/);
  });
});
