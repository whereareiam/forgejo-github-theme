(() => {
  // GitHub's "N selected" while issues are ticked. Forgejo swaps the filter bar for the bulk actions on every change of
  // a row's checkbox or the select-all one; this listener runs after its own, on the document, and shows the phrase for
  // the number of ticked rows in place of Open and Closed. list.tmpl renders the phrase for every count the page can
  // have, each in its language's plural form; without the wording add-on they are empty, and Open and Closed stay.
  const selection = document.querySelector("[data-theme-issue-selection]");
  const bar = selection?.closest("#issue-actions");
  if (!selection || !bar) return;
  const states = bar.querySelector(".issue-list-toolbar-left > .switch");

  const update = () => {
    const count = document.querySelectorAll(".issue-checkbox:checked").length;
    const phrase = selection.querySelector(`[data-count="${count}"]`);
    const shown = Boolean(phrase?.textContent.trim());
    for (const child of selection.children) child.hidden = child !== phrase;
    // Forgejo's utility class, as for its own bars: the switch sets its display, which the hidden attribute would lose to.
    selection.classList.toggle("tw-hidden", !shown);
    states?.classList.toggle("tw-hidden", shown);
  };

  document.addEventListener("change", event => {
    if (event.target?.matches?.(".issue-checkbox, .issue-checkbox-all")) update();
  });
})();
