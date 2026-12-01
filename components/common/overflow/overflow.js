(() => {
  // GitHub keeps a list's filters on one row and moves the ones that do not fit, from the end, behind a "⋯" menu. A
  // row marked data-theme-overflow ends with that menu (overflow.tmpl); the row may take its parent's width less what
  // the parent's other children take, such as the display density toggle after a list's filters. The items keep
  // their own markup and listeners when they move, so their menus work in either place.
  const widths = new WeakMap();

  // The parent's width left for the row: its other children are laid out beside it, each with the parent's gap. Null
  // while the parent has no width, before it is laid out.
  const room = row => {
    const parent = row.parentElement;
    if (!parent?.clientWidth) return null;
    const gap = parseFloat(getComputedStyle(parent).columnGap) || 0;
    let taken = 0;
    for (const sibling of parent.children) {
      const width = sibling === row ? 0 : sibling.getBoundingClientRect().width;
      if (width) taken += width + gap;
    }
    return parent.clientWidth - taken;
  };

  const layout = row => {
    const more = row.querySelector(":scope > .theme-overflow");
    const holder = more?.querySelector(".theme-overflow-items");
    const available = room(row);
    if (!holder || available === null) return;
    // The items in the row come first; those already moved out are the last ones, in the same order.
    const items = [...row.children].filter(item => item !== more).concat([...holder.children]);
    more.hidden = false;
    for (const item of [more, ...row.children]) widths.set(item, item.getBoundingClientRect().width);
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    const width = item => widths.get(item) ?? 0;

    let count = items.length;
    if (items.reduce((sum, item, index) => sum + width(item) + (index ? gap : 0), 0) > available) {
      const room = available - width(more) - gap;
      let used = 0;
      for (count = 0; count < items.length; count++) {
        const next = used + width(items[count]) + (count ? gap : 0);
        if (next > room) break;
        used = next;
      }
    }

    // Move only the items that change place, so focus and open menus elsewhere stay where they are.
    for (const item of items.slice(0, count)) if (item.parentElement !== row) row.insertBefore(item, more);
    for (const item of items.slice(count).reverse()) if (item.parentElement !== holder) holder.prepend(item);
    more.hidden = count === items.length;
    if (more.hidden) more.open = false;
  };

  for (const row of document.querySelectorAll("[data-theme-overflow]")) {
    // The parent's width follows the window and the sidebar, and its other children keep their size, never the row's
    // own content, so this cannot loop.
    if (row.parentElement) new ResizeObserver(() => layout(row)).observe(row.parentElement);
    void document.fonts?.ready.then(() => layout(row));
  }
})();
