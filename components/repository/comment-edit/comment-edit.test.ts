import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");
const form = read("components/repository/comment-edit/comment-edit.tmpl");
const css = read("components/repository/comment-edit/comment-edit.css");

describe("comment edit form", () => {
  it("is the one form of the conversation and the diff", () => {
    for (const page of ["templates/repo/issue/view_content.tmpl", "templates/repo/diff/box.tmpl"]) {
      const template = read(page);
      expect(template.split('{{template "components/repository/comment-edit/comment-edit" .}}')).toHaveLength(2);
      expect(template).not.toContain("issue-comment-editor-template");
    }
    expect(read("templates/base/component_assets.tmpl")).toContain(
      "/css/components/repository/comment-edit/comment-edit.css"
    );
  });

  it("keeps what Forgejo's edit script looks for", () => {
    expect(form).toContain('<template id="issue-comment-editor-template">');
    expect(form).toContain('"DropzoneParentContainer" ".ui.form"');
    expect(form).toMatch(/class="ui comment form /);
    for (const name of ["cancel-edit", "save-edit"]) expect(form).toContain(`data-button-name="${name}"`);
  });

  it("puts the attach line inside the editor, and only where attachments are on", () => {
    expect(form).toContain("{{if .IsAttachmentEnabled}}{{$upload = .}}{{end}}");
    expect(form).toContain('"Upload" $upload');
    expect(form).not.toContain("repo/upload");
  });

  it("hides the reactions only while the form is open", () => {
    expect(css).toMatch(
      /\.comment-body:has\(> \.edit-content-zone:not\(\.tw-hidden\)\) \{[^}]*& \+ \.segment\.reactions \{\s*display: none;/
    );
    expect(read("styles/pages/issue-conversation.css")).toMatch(
      /& \.edit-content-zone:not\(\.tw-hidden\) ~ \.conversation-body-actions \{\s*display: none;/
    );
  });

  it("leaves the composer's margin to the composer", () => {
    expect(read("styles/pages/issue-conversation.css")).toContain("& .comment.form:not(.theme-comment-edit) {");
  });
});
