(() => {
  // The menus of a list's filter bar, the issue lists' filters and bulk actions and the Actions run list's filters, are
  // GitHub's SelectPanel (styles/components/issues/select_panel.ts), where the arrow keys only highlight a choice.
  // Fomantic selects it (its selectOnKeydown setting), marking it .active, which its own CSS sets in bold with
  // !important. Forgejo starts its dropdowns after this script runs, so the setting changes when one of these menus
  // takes focus, which comes before any key: opening it focuses it or its filter field.
  //
  // GitHub's panel also opens with the keyboard on its first choice, highlighted; Fomantic starts with none. When the
  // menu is shown, the first choice the filter field leaves in takes Fomantic's .selected, where its arrow keys start.
  const highlightFirst = menu => {
    const choices = [...menu.querySelectorAll(":scope > .item")].filter(item => item.offsetParent !== null);
    if (choices.length && !choices.some(item => item.classList.contains("selected")))
      choices[0].classList.add("selected");
  };
  document.addEventListener("focusin", event => {
    const dropdown = event.target?.closest?.(".filter.menu .ui.dropdown");
    const jQuery = window.jQuery;
    // A dropdown Forgejo has not started stays as it is: Fomantic would start it with its defaults.
    if (!dropdown || !jQuery?.(dropdown).data("module-dropdown")) return;
    jQuery(dropdown).dropdown("setting", "selectOnKeydown", false);
    const menu = dropdown.querySelector(":scope > .menu");
    if (menu) requestAnimationFrame(() => highlightFirst(menu));
  });
})();
