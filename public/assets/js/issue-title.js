// Forgejo already routes Ctrl/Cmd+Enter to the same handler as Save, including a pull request's base branch.
document.querySelector("#issue-title-editor input")?.addEventListener("keydown", event => {
  if (event.key !== "Enter" || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  if (event.isComposing || event.repeat || event.defaultPrevented) return;
  event.preventDefault();
  event.currentTarget.dispatchEvent(new CustomEvent("ce-quick-submit", { bubbles: true }));
});
