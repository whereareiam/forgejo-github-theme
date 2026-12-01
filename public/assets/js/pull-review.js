(() => {
  // A next step that leads to Forgejo's command line instructions opens the folded details it sits in, as following
  // the link without the script does in browsers that open <details> for a fragment.
  for (const link of document.querySelectorAll(".github-pull-overview [data-pull-overview-reveal]")) {
    link.addEventListener("click", event => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      for (let details = target.closest("details"); details; details = details.parentElement?.closest("details"))
        details.open = true;
      target.scrollIntoView({ block: "start" });
      target.querySelector(":scope > summary")?.focus({ preventScroll: true });
    });
  }
})();

(() => {
  // An open segment lies over the conversation like a menu, so Escape and a click elsewhere close it, as GitHub's do.
  // Opening one closes the others through the <details> elements' shared name.
  const segments = document.querySelector(".github-pull-overview-segments");
  if (!segments) return;
  const close = () => {
    for (const segment of segments.querySelectorAll(":scope > details[open]")) segment.open = false;
  };
  document.addEventListener("click", event => {
    if (!segments.contains(event.target)) close();
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !segments.querySelector(":scope > details[open]")) return;
    const focused = segments.contains(document.activeElement);
    const open = segments.querySelector(":scope > details[open]");
    close();
    if (focused) open.querySelector(":scope > summary").focus();
  });
})();

(() => {
  const actions = document.querySelector(".github-pull-overview-actions");
  const form = actions?.querySelector(":scope > #pull-request-merge-form");
  if (!form) return;
  // Forgejo colours the collapsed button red whenever checks are unmet, even when the action
  // only schedules the merge. Forgejo 17 keeps that choice inside its Vue form and renders no
  // attribute for it; the button then appends textAutoMergeButtonWhenSucceed from the page data
  // to the merge style's label, so a label ending in it is a scheduled merge.
  const text = value => value?.replace(/\s+/g, " ").trim() ?? "";
  const sync = () => {
    const label = text(form.querySelector(".merge-button .button-text")?.textContent);
    const scheduled = text(window.config?.pageData?.pullRequestMergeForm?.textAutoMergeButtonWhenSucceed);
    actions.classList.toggle("merge-scheduled", Boolean(scheduled) && label.endsWith(scheduled));
  };
  sync();
  new MutationObserver(sync).observe(form, { childList: true, subtree: true, characterData: true });
})();
