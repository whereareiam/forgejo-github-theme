// Refined GitHub's unfinished-comments, off unless an admin or a user stylesheet sets --custom-unfinished-comments: 1
// on :root. On an issue or pull request page, or a new pull request's, a hidden tab whose comment editor holds text that
// was not sent gets "✏️ Comment - " in front of its title, so the tab with the draft stands out; showing the tab
// again restores the title.
//
// A comment is unsent when its editor's text differs from the text it started with: for an open edit of an existing
// comment, the comment's saved text, which Forgejo keeps beside the edit box and updates when the edit is saved; for
// every other editor (a new comment, a review comment, a reply), the text the page rendered in it. A closed edit box
// keeps its last text until it opens again, so an editor inside a hidden part of the page does not count. Forgejo's
// own dirty mark cannot decide this: it only knows the forms that exist when the page loads, not an edit box or a
// review comment opened later.
(() => {
  const { label } = document.currentScript.dataset;
  if (Number(getComputedStyle(document.documentElement).getPropertyValue("--custom-unfinished-comments").trim()) !== 1)
    return;
  if (!document.querySelector(".page-content.issue, .page-content.compare.pull")) return;

  const prefix = `✏️ ${label} - `;

  const startingText = field => {
    const zone = field.closest(".edit-content-zone");
    const saved = zone?.parentElement?.querySelector(":scope > .raw-content");
    return saved ? saved.textContent : field.defaultValue;
  };
  const unsent = () =>
    [...document.querySelectorAll("textarea.markdown-text-editor")].some(
      field => !field.closest(".tw-hidden") && field.value !== startingText(field)
    );

  document.addEventListener("visibilitychange", () => {
    const title = document.title.startsWith(prefix) ? document.title.slice(prefix.length) : document.title;
    document.title = document.visibilityState === "hidden" && unsent() ? prefix + title : title;
  });
})();
