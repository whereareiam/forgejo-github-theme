import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const css = read("./status-icon.css");
const template = read("./status-icon.tmpl");
const pull = read("../../../templates/repo/issue/view_content/pull.tmpl");

describe("status icon", () => {
  it("draws GitHub's 42px ring of the tone's muted colour around a 28px glyph of its emphasis colour", () => {
    expect(css).toMatch(/\.theme-status-icon \{[^}]*width: 42px;\s*height: 42px;\s*border-radius: 50%;/);
    expect(css).toMatch(/\.theme-status-icon-glyph \{[^}]*width: 28px;\s*height: 28px;\s*border-radius: 50%;/);
    for (const tone of ["success", "attention", "danger", "done"])
      expect(css).toContain(
        `&.theme-status-icon-${tone} {\n    --status-icon-ring: var(--github-bgColor-${tone}-muted);\n    --status-icon-glyph: var(--github-bgColor-${tone}-emphasis);`
      );
    expect(css).toContain("--status-icon-ring: var(--github-bgColor-neutral-muted);");
    expect(css).not.toMatch(/box-shadow|!important/);
  });

  it("turns the checks spinner only for visitors who do not ask for less motion", () => {
    expect(template).toContain('{{- svg "octicon-circle" 16 "theme-status-icon-spinner-still" -}}');
    expect(css).toMatch(/\.theme-status-icon-spinner \{[^]*?transform: scale\(1\.5\);/);
    expect(css).toMatch(
      /& > \.theme-status-icon-spinner-arc \{\s*animation: theme-status-icon-spin 1s linear infinite;/
    );
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toMatch(/& > \.theme-status-icon-spinner-arc \{\s*display: none;/);
    expect(reduced).toMatch(/& > \.theme-status-icon-spinner-still \{\s*display: block;/);
  });

  it("gives each pull request state GitHub's tone, icon and icon size", () => {
    const decision = pull.slice(pull.indexOf("{{$tone := "), pull.indexOf("{{$hasPendingPullRequestMergeTip"));
    const branch = (condition: string) => decision.split("\n").find(line => line.includes(condition)) ?? "";
    expect(decision).toMatch(
      /^\{\{\$tone := "danger"\}\}\n\{\{\$icon := "theme-mergeability-failure"\}\}\n\{\{\$iconSize := 12\}\}/
    );
    expect(branch('eq $state "merged"')).toContain('{{$tone = "done"}}{{$icon = "octicon-git-merge"}}');
    expect(branch('eq $state "closed"')).toContain('{{if eq $next "delete_branch"}}{{$tone = "danger"}}{{end}}');
    expect(branch('eq $state "draft"')).toContain('{{$tone = "neutral"}}{{$icon = "octicon-git-pull-request-draft"}}');
    expect(branch('(eq $blocker "approvals")')).toContain(
      '{{$tone = "attention"}}{{$icon = "theme-clock-hands"}}{{$iconSize = 24}}'
    );
    expect(branch('eq $blocker "rejection"')).toContain('{{$icon = "theme-changes-requested"}}{{$iconSize = 16}}');
    expect(branch('eq $blocker "checks_pending"')).toContain(
      '{{$tone = "attention"}}{{$icon = "theme-checks-spinner"}}'
    );
    expect(branch("not $checksPassed")).toContain('{{$tone = "neutral"}}{{$icon = "theme-review-approved"}}');
    expect(branch("{{else}}")).toContain('{{$tone = "success"}}{{$icon = "theme-review-approved"}}{{$iconSize = 16}}');
    // Every icon the decision names is an octicon or one the component draws.
    for (const [, icon] of decision.matchAll(/\$icon = "([^"]+)"/g))
      expect(icon.startsWith("octicon-") || template.includes(`"${icon}"`), icon).toBe(true);
  });
});
