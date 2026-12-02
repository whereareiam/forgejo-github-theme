(() => {
  // GitHub keeps a row of controls on one line and moves the ones that do not fit, from the end, behind a "⋯" menu: a
  // list's filters, and the formatting buttons of the comment editor. A row marked data-theme-overflow ends with that
  // menu (overflow.tmpl). Its items are its children, or, when the attribute names a selector, the elements inside it
  // that match, such as the editor's buttons inside their groups; an item comes back to the element it came from. The
  // row may take its parent's width less what the parent's other children take, such as the display density toggle
  // after a list's filters or the Write and Preview tabs before the editor's buttons. The items keep their own markup
  // and listeners when they move, so they work in either place.
  //
  // Each item's end is remembered from the row, measured from the start of its first item, so the room the first n
  // items need includes whatever separates them, such as the gaps between filters or the dividers between groups.
  const ends = new WeakMap();
  const homes = new WeakMap();

  // The parent's content width left for the row: its other children are laid out beside it, each with the parent's
  // gap. Null while the parent has no width, before it is laid out.
  const room = row => {
    const parent = row.parentElement;
    if (!parent?.clientWidth) return null;
    const style = getComputedStyle(parent);
    const gap = parseFloat(style.columnGap) || 0;
    let taken = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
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
    // The items in the row come first, in their order; those already moved out are the last ones, in the same order.
    const selector = row.getAttribute("data-theme-overflow");
    const items = selector
      ? [...row.querySelectorAll(selector)]
      : [...row.children].filter(item => item !== more).concat([...holder.children]);
    const placed = items.filter(item => item.parentElement !== holder);
    const boxes = placed.map(item => item.getBoundingClientRect());
    const start = boxes.find(box => box.width);
    // A row whose items have no box, such as the editor's buttons while it shows the preview, keeps its layout.
    if (placed.length && !start) return;
    let end = 0;
    placed.forEach((item, index) => {
      if (!homes.has(item)) homes.set(item, item.parentElement);
      if (boxes[index].width) end = boxes[index].right - start.left;
      ends.set(item, end);
    });
    more.hidden = false;
    const extra = (parseFloat(getComputedStyle(row).columnGap) || 0) + more.getBoundingClientRect().width;
    const needs = count => (count ? (ends.get(items[count - 1]) ?? 0) : 0);

    let count = items.length;
    if (needs(count) > available) while (count && needs(count) + extra > available) count--;

    // Move only the items that change place, so focus and open menus elsewhere stay where they are.
    for (const item of items.slice(0, count)) {
      if (item.parentElement !== holder) continue;
      const home = homes.get(item) ?? row;
      if (home === row) row.insertBefore(item, more);
      else home.append(item);
    }
    for (const item of items.slice(count).reverse()) if (item.parentElement !== holder) holder.prepend(item);
    more.hidden = count === items.length;
    if (more.hidden) more.open = false;
  };

  const watched = new WeakSet();
  const watch = row => {
    if (watched.has(row)) return;
    watched.add(row);
    // The parent's width follows the window and the sidebar, and its other children keep their size, never the row's
    // own content, so this cannot loop.
    if (row.parentElement) new ResizeObserver(() => layout(row)).observe(row.parentElement);
    void document.fonts?.ready.then(() => layout(row));
  };
  const scan = root => {
    if (root.matches?.("[data-theme-overflow]")) watch(root);
    for (const row of root.querySelectorAll?.("[data-theme-overflow]") ?? []) watch(row);
  };
  scan(document);
  // Forgejo adds rows later too, such as the editor of a comment being edited or of a new comment on a diff line.
  new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) if (node.nodeType === 1) scan(node);
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
