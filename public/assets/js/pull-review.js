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
  // The merge button's variant, decided here and nowhere else: GitHub's primary button only while the pull request is
  // ready to merge (the overview's success tone), and a default button for everything else it offers, enabling
  // auto-merge and merging past unmet requirements included. The stylesheet paints the controls' data-merge-button.
  // Forgejo's Vue form colours its group by other rules (grey for a merge that adds no changes, red while checks are
  // unmet, primary otherwise) and keeps the chosen action inside the component. Its button appends
  // textAutoMergeButtonWhenSucceed from the page data to the merge style's label, so a label ending in it schedules
  // the merge; such a label is never primary, since Forgejo offers no auto-merge to a pull request that is ready.
  // The caret's menu is GitHub's single-select menu: it marks the merge style the button runs, and gives each style
  // the description the template holds for it under its name, as GitHub lists each method with a line about it. A
  // menu item names its style by Forgejo's label, with the auto-merge suffix where it only schedules the merge.
  const overview = document.querySelector(".github-pull-overview");
  const actions = overview?.querySelector(".github-pull-overview-actions");
  const form = actions?.querySelector(":scope > #pull-request-merge-form");
  if (!form) return;
  const data = window.config?.pageData?.pullRequestMergeForm;
  const descriptions = actions.querySelector(":scope > #pull-merge-style-descriptions")?.content;
  const text = value => value?.replace(/\s+/g, " ").trim() ?? "";
  // Forgejo's own text of an item, without the description added to it.
  const ownText = element =>
    text(
      [...(element?.childNodes ?? [])]
        .filter(node => node.nodeType === 3)
        .map(node => node.textContent)
        .join("")
    );
  const describe = (item, name, suffix) => {
    const action = item.querySelector(".action-text");
    const style = data?.mergeStyles?.find(entry =>
      [entry.textDoMerge, `${entry.textDoMerge} ${suffix}`].includes(name)
    );
    const description = text(descriptions?.querySelector(`[data-merge-style="${style?.name}"]`)?.textContent);
    let line = action?.querySelector(":scope > .merge-style-description");
    item.toggleAttribute("data-merge-style-described", Boolean(description));
    if (!description) return line?.remove();
    if (!line) {
      line = document.createElement("span");
      line.className = "merge-style-description";
      action.append(line);
    }
    if (line.textContent !== description) line.textContent = description;
  };
  const sync = () => {
    const label = text(form.querySelector(".merge-button .button-text")?.textContent);
    const suffix = text(data?.textAutoMergeButtonWhenSucceed);
    const scheduling = Boolean(suffix) && label.endsWith(suffix);
    const variant = overview.dataset.mergeTone === "success" && !scheduling ? "primary" : "default";
    if (actions.dataset.mergeButton !== variant) actions.dataset.mergeButton = variant;
    const style = scheduling ? text(label.slice(0, -suffix.length)) : label;
    for (const item of form.querySelectorAll(".merge-button .menu > .item")) {
      const name = ownText(item.querySelector(".action-text"));
      item.toggleAttribute("data-merge-style-selected", Boolean(label) && (name === label || name === style));
      describe(item, name, suffix);
    }
    place(form.querySelector(".merge-button .menu.show"));
  };
  // GitHub keeps an open menu on the screen. Hung from the caret's right edge, the 320px menu of a narrow button on a
  // phone would start off the screen's left edge, so it moves right until it starts 16px from it.
  const place = menu => {
    if (!menu) return;
    menu.style.translate = "";
    const left = menu.getBoundingClientRect().left;
    if (left < 16) menu.style.translate = `${16 - left}px 0`;
  };
  sync();
  // The menu opens by Forgejo's class "show" on it.
  new MutationObserver(sync).observe(form, {
    childList: true,
    subtree: true,
    characterData: true,
    attributeFilter: ["class"],
  });
})();
