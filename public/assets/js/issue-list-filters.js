(() => {
  // The issue list's filter and bulk action menus are GitHub's SelectPanel (styles/components/issues/select_panel.ts),
  // where the arrow keys only highlight a choice. Fomantic selects it (its selectOnKeydown setting), marking it .active,
  // which its own CSS sets in bold with !important. Forgejo starts its dropdowns after this script runs, so the setting
  // changes when one of these menus takes focus, which comes before any key: opening it focuses it or its filter field.
  document.addEventListener("focusin", event => {
    const dropdown = event.target?.closest?.(".issue-list-toolbar-right .ui.dropdown");
    const jQuery = window.jQuery;
    // A dropdown Forgejo has not started stays as it is: Fomantic would start it with its defaults.
    if (!dropdown || !jQuery?.(dropdown).data("module-dropdown")) return;
    jQuery(dropdown).dropdown("setting", "selectOnKeydown", false);
  });
})();
