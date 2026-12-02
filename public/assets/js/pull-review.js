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
  // menu item names its style by Forgejo's label, with the auto-merge suffix where it only schedules the merge. It
  // also has GitHub's roles and keyboard, below, which Forgejo's menu of plain elements lacks.
  const overview = document.querySelector(".github-pull-overview");
  const actions = overview?.querySelector(".github-pull-overview-actions");
  const form = actions?.querySelector(":scope > #pull-request-merge-form");
  if (!form) return;
  const data = window.config?.pageData?.pullRequestMergeForm;
  const phrases = actions.querySelector(":scope > #pull-merge-menu-phrases")?.content;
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
    const description = text(phrases?.querySelector(`[data-merge-style="${style?.name}"]`)?.textContent);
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
      const selected = Boolean(label) && (name === label || name === style);
      item.toggleAttribute("data-merge-style-selected", selected);
      describe(item, name, suffix);
      announce(item, name, suffix, selected, scheduling);
    }
    const caret = caretOf();
    if (caret) {
      const menuLabel = text(phrases?.querySelector("[data-merge-menu-label]")?.textContent);
      setAttributes(caret, {
        role: "button",
        tabindex: "0",
        "aria-haspopup": "menu",
        "aria-expanded": String(isOpen()),
        "aria-label": menuLabel,
      });
      setAttributes(menuOf(), { role: "menu", "aria-label": menuLabel });
    }
    place(form.querySelector(".merge-button .menu.show"));
  };
  // The menu's roles for a screen reader, GitHub's single-select menu's: each merge method is a menuitemradio, and so
  // is Forgejo's clock beside it, which picks the same method for when checks succeed, named as Forgejo's button then
  // reads. The row around them is only layout. A method that carries a line about it is described by it.
  const setAttributes = (element, attributes) => {
    for (const [name, value] of Object.entries(attributes))
      if (element && value !== undefined && element.getAttribute(name) !== value) element.setAttribute(name, value);
  };
  const announce = (item, name, suffix, selected, scheduling) => {
    const action = item.querySelector(":scope > .action-text");
    const clock = item.querySelector(":scope > .auto-merge-small");
    // Where the method has its clock beside it, the clock is the checked entry while the button schedules the merge.
    const scheduled = Boolean(clock) && scheduling;
    const line = action?.querySelector(":scope > .merge-style-description");
    if (line && !line.id) line.id = `merge-style-description-${[...item.parentElement.children].indexOf(item)}`;
    setAttributes(item, { role: "none" });
    setAttributes(action, {
      role: "menuitemradio",
      tabindex: "-1",
      "aria-label": name,
      "aria-checked": String(selected && !scheduled),
    });
    if (line) setAttributes(action, { "aria-describedby": line.id });
    else action?.removeAttribute("aria-describedby");
    if (clock)
      setAttributes(clock, {
        role: "menuitemradio",
        tabindex: "-1",
        "aria-label": `${name} ${suffix}`,
        "aria-checked": String(selected && scheduled),
      });
  };
  const caretOf = () => form.querySelector(".merge-button > .ui.dropdown.icon.button");
  const menuOf = () => caretOf()?.querySelector(":scope > .menu");
  const isOpen = () => Boolean(menuOf()?.classList.contains("show"));
  // The keyboard, as in GitHub's menus: on the caret, Enter, Space and the down arrow open the menu at the chosen
  // method, and the up arrow at the last one. In the menu, the arrows move and wrap, Home and End jump, Enter and Space
  // pick and close it, and Escape closes it; both give the focus back to the caret, which Tab leaves for the next
  // control. Forgejo's menu opens and closes by a click on the caret and picks by a click on an entry.
  const entries = () => [
    ...(menuOf()?.querySelectorAll(":scope > .item > :is(.action-text, .auto-merge-small)") ?? []),
  ];
  const toggle = () => caretOf()?.click();
  const openAt = choose => {
    if (!isOpen()) toggle();
    requestAnimationFrame(() => {
      const list = entries();
      choose(list)?.focus();
    });
  };
  const close = () => {
    if (isOpen()) toggle();
  };
  form.addEventListener("keydown", event => {
    const caret = caretOf();
    if (!caret || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target === caret) {
      if (["Enter", " ", "ArrowDown"].includes(event.key)) {
        event.preventDefault();
        openAt(list => list.find(entry => entry.getAttribute("aria-checked") === "true") ?? list[0]);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        openAt(list => list.at(-1));
      } else if (event.key === "Escape" && isOpen()) {
        event.preventDefault();
        close();
      }
      return;
    }
    const list = entries();
    const index = list.indexOf(event.target);
    if (index < 0) return;
    const move = {
      ArrowDown: (index + 1) % list.length,
      ArrowUp: (index - 1 + list.length) % list.length,
      Home: 0,
      End: list.length - 1,
    }[event.key];
    if (move !== undefined) {
      event.preventDefault();
      list[move].focus();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.target.click();
      close();
      caret.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
      caret.focus();
    } else if (event.key === "Tab") {
      close();
      caret.focus();
    }
  });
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
