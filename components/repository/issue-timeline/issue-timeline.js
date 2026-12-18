(() => {
  const toolbar = document.querySelector(".theme-issue-timeline");
  if (!toolbar) return;
  const timeline = toolbar.parentElement;
  const end = timeline.querySelector("#insert-timeline");
  const composer = timeline.querySelector(":scope > .comment.form");
  const mentions = toolbar.querySelector(".issue-mentions");
  const activity = document.getElementById("issue-activity");
  const filters = activity.querySelectorAll('input[name="activity"]');
  const fold = activity.querySelector("[data-fold]");
  const triggers = document.querySelectorAll("[data-activity]");
  const mobile = window.matchMedia("(max-width: 767.98px)");
  const entries = () => [
    ...timeline.querySelectorAll(":scope > .timeline-item[id]:not(.first), :scope > .timeline-item-group[id]"),
  ];
  const clean = node => node?.textContent.replace(/\s+/g, " ").trim() ?? "";
  const time = row => row.querySelector("relative-time");
  const reference = row => row.querySelector(".detail a[href]");
  const activeReference = row =>
    row.dataset.timelineKind === "reference" && !row.querySelector("del") && reference(row);
  let newestFirst = false;
  let activityNewest = false;
  let history = [];
  const ordered = newest => (newest ? [...history].reverse() : history);

  // The issue view has already checked cross-repository permissions and rendered the current state icon.
  function listReferences() {
    const links = new Map();
    const actions = new Set();
    const pulls = [];
    for (const row of ordered(true)) {
      const link = activeReference(row);
      if (!link) continue;
      const key = link.href.split("#")[0];
      if (!links.has(key)) links.set(key, { link, row });

      // Forgejo resolves the latest close/reopen action per PR. A later plain mention changes neither.
      const action = row.dataset.pullAction;
      if (!action || actions.has(key)) continue;
      actions.add(key);
      const state = link.querySelector(".issue-reference-state[data-pull-label]");
      if (action !== "close" || !state) continue;
      const pull = document.createElement("a");
      pull.href = key;
      pull.target = "_blank";
      pull.rel = "noopener";
      pull.title = clean(link.querySelector("b"));
      pull.append(state.cloneNode(true), state.dataset.pullLabel);
      pulls.push(pull);
    }
    const items = [];
    for (const { link, row } of links.values()) {
      const item = document.createElement("li");
      item.append(link.cloneNode(true));
      const stamp = time(row);
      if (stamp) item.append(stamp.cloneNode(true));
      items.push(item);
    }
    mentions.querySelector("ul").replaceChildren(...items);
    mentions.querySelector(".theme-counter").textContent = String(items.length);
    mentions.hidden = !items.length;
    for (const header of document.querySelectorAll(".issue-closing-pulls")) {
      header.replaceChildren(...pulls.map(pull => pull.cloneNode(true)));
      header.hidden = !pulls.length;
    }
  }

  // Group only adjacent updates with the same author and action. The original rows stay addressable in Activity.
  function appendLabels(batch, row) {
    const labels = batch.querySelector(".labels-list");
    for (const link of row.querySelectorAll(":scope > .text .labels-list > a"))
      labels.append(link.cloneNode(true), " ");
  }
  function groupEvents(rows) {
    let first = null;
    for (const row of rows) {
      row.removeAttribute("data-grouped");
      row.querySelector(":scope > .issue-label-batch")?.remove();
      const action = activeReference(row) ? "reference" : row.dataset.labelAction;
      const author = action && row.querySelector(":scope > .text .author");
      if (!author || action === "both") {
        first = null;
        continue;
      }
      const stamp = Date.parse(time(row)?.getAttribute("datetime"));
      if (
        first &&
        first.action === action &&
        first.author.href === author.href &&
        Math.abs(first.stamp - stamp) <= 5 * 60 * 1000
      ) {
        row.dataset.grouped = action;
        if (action !== "reference") {
          if (!first.batch) {
            first.batch = toolbar
              .querySelector(`template[data-batch="${action}"]`)
              .content.firstElementChild.cloneNode(true);
            first.batch.prepend(first.author.cloneNode(true), " ");
            const date = time(first.row);
            if (date) first.batch.querySelector("time").replaceWith(date.cloneNode(true));
            first.row.append(first.batch);
            appendLabels(first.batch, first.row);
          }
          appendLabels(first.batch, row);
        }
      } else {
        first = { action, author, row, stamp };
      }
    }
  }

  function sortMenu(container, change) {
    const menu = container.querySelector(".issue-sort");
    const trigger = menu.querySelector("summary");
    const label = trigger.getAttribute("aria-label");
    function select(input) {
      const option = input.closest("label");
      const title = label + " · " + clean(option.querySelector("span"));
      trigger.setAttribute("aria-label", title);
      trigger.dataset.tooltipContent = title;
      trigger.replaceChildren(option.querySelector("svg:last-of-type").cloneNode(true));
    }
    select(menu.querySelector("input[checked]"));
    menu.addEventListener("change", event => {
      select(event.target);
      change(event.target.value === "newest");
    });
  }

  // Arrow keys move through choices without toggling filters.
  for (const menu of document.querySelectorAll(".issue-timeline-heading .theme-dropdown")) {
    menu.addEventListener("keydown", event => {
      if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
      event.preventDefault();
      menu.open = true;
      const inputs = [...menu.querySelectorAll("input")];
      const index = inputs.indexOf(event.target);
      const next = event.key === "ArrowDown" ? index + 1 : (index < 0 ? 0 : index) - 1;
      inputs[(next + inputs.length) % inputs.length].focus();
    });
    menu.addEventListener("keydown", event => {
      if (event.key === "Enter" && event.target.matches("input")) {
        event.preventDefault();
        event.target.click();
      }
    });
    menu.addEventListener("click", event => {
      if (event.target.matches("input[type=radio]")) {
        menu.open = false;
        menu.querySelector("summary").focus();
      }
    });
  }

  function categories(row) {
    if (row.matches(".comment")) return ["comment"];
    switch (row.dataset.timelineKind) {
      case "reference":
      case "commit":
        return ["references"];
      case "status":
        return ["status"];
      case "relationships":
        return ["relationships"];
      case "moderation":
        return ["moderation"];
      case "batch":
        if (row.hasAttribute("data-status-change"))
          return row.querySelector(".labels-list") ? ["status", "metadata"] : ["status"];
    }
    return ["metadata"];
  }

  // Keep links and rendered Markdown. Only the original entry owns editing, form controls and fragment IDs.
  function copyContent(source) {
    const copy = source.cloneNode(true);
    for (const control of copy.querySelectorAll("button, form, template:not(.comment-action), .issue-preview-toggle"))
      control.remove();
    for (const input of copy.querySelectorAll("input")) {
      input.disabled = true;
      input.removeAttribute("name");
    }
    for (const node of [copy, ...copy.querySelectorAll("[id], [data-can-edit], .issue-preview-collapsed")]) {
      node.removeAttribute("id");
      node.removeAttribute("data-can-edit");
      node.classList.remove("issue-preview-collapsed");
      node.style.removeProperty("--issue-code-space");
    }
    return copy;
  }

  const expanded = new WeakMap();
  function activityItem(row) {
    const item = document.createElement("li");
    if (row.matches(".comment")) {
      const details = document.createElement("details");
      details.className = "activity-comment";
      const summary = document.createElement("summary");
      const header = row.querySelector(".comment-header-left");
      const heading = copyContent(header);
      const action = heading.querySelector("template.comment-action");
      if (action) {
        heading.querySelector("a:has(relative-time)").replaceWith(action.content);
        action.remove();
      }
      summary.append(heading);
      const body = row.querySelector(".comment-body .render-content");
      const content = document.createElement("div");
      if (body) content.append(copyContent(body));
      for (const reaction of row.querySelectorAll(".reactions .comment-reaction-button")) {
        const count = document.createElement("span");
        count.className = "activity-reaction";
        count.append(...copyContent(reaction).childNodes);
        content.append(count);
      }
      details.open = expanded.get(row) ?? fold.getAttribute("aria-pressed") === "true";
      details.addEventListener("toggle", () => expanded.set(row, details.open));
      details.append(summary, content);
      item.append(details);
    } else {
      const icon = row.querySelector(".badge svg");
      if (icon) item.append(copyContent(icon));
      const line = document.createElement("div");
      for (const part of row.querySelectorAll(
        ":scope > .avatar, :scope > .text:not(.issue-label-batch), :scope > del, :scope > .detail"
      )) {
        line.append(copyContent(part), " ");
      }
      if (!line.children.length) {
        const link = document.createElement("a");
        link.href = "#" + row.id;
        link.textContent = clean(row);
        line.append(link);
      }
      item.append(line);
    }
    return item;
  }

  function renderActivity() {
    const types = new Set([...filters].filter(input => input.checked).map(input => input.value));
    const items = ordered(activityNewest)
      .filter(row => categories(row).some(type => types.has(type)))
      .map(activityItem);
    activity.querySelector("ol").replaceChildren(...items);
    activity.querySelector(":scope > p").hidden = items.length > 0;
    fold.disabled = !items.some(item => item.querySelector(".activity-comment"));
  }
  function showActivity() {
    if (mobile.matches) activity.showModal();
    else activity.show();
    activity.parentElement.toggleAttribute("data-activity-open", !mobile.matches);
    document.body.classList.toggle("issue-activity-modal", mobile.matches);
    for (const trigger of triggers) trigger.setAttribute("aria-expanded", "true");
  }
  function closeActivity() {
    activity.close();
    activity.parentElement.removeAttribute("data-activity-open");
    document.body.classList.remove("issue-activity-modal");
    for (const trigger of triggers) trigger.setAttribute("aria-expanded", "false");
  }
  for (const trigger of triggers) {
    trigger.addEventListener("click", () => {
      if (activity.open) return closeActivity();
      renderActivity();
      showActivity();
    });
  }
  mobile.addEventListener("change", () => {
    if (!activity.open) return;
    activity.close();
    showActivity();
  });
  activity.querySelector("[data-close]").addEventListener("click", closeActivity);
  activity.addEventListener("cancel", event => {
    event.preventDefault();
    closeActivity();
  });
  activity.addEventListener("click", event => {
    if (event.target.closest('a[href^="#"]')) closeActivity();
  });
  document.addEventListener(
    "keydown",
    event => {
      if (!activity.open || event.key !== "Escape") return;
      if (document.querySelector(".theme-dropdown[open]")) event.preventDefault();
      else closeActivity();
    },
    true
  );
  for (const input of filters) input.addEventListener("change", renderActivity);
  fold.addEventListener("click", () => {
    const open = fold.getAttribute("aria-pressed") !== "true";
    fold.setAttribute("aria-pressed", String(open));
    fold.setAttribute(
      "aria-label",
      (open ? toolbar.dataset.collapse : toolbar.dataset.expand) + " · " + clean(toolbar.querySelector("h2"))
    );
    for (const row of history) expanded.delete(row);
    for (const details of activity.querySelectorAll(".activity-comment")) details.open = open;
  });
  sortMenu(activity, newest => {
    activityNewest = newest;
    renderActivity();
    activity.scrollTop = 0;
  });

  // One control per block. Code contributes its own visible height to the surrounding comment's allowance,
  // so expanding one block never clips a later block or collapses the prose below it.
  const previews = new Map();
  function measure(body) {
    const toggle = previews.get(body);
    if (!toggle || !body.isConnected) return;
    if (!body.matches("pre")) {
      let extra = 0;
      for (const block of body.querySelectorAll("pre, .issue-preview-toggle")) extra += block.offsetHeight;
      body.style.setProperty("--issue-code-space", extra + "px");
    }
    const limit = parseFloat(getComputedStyle(body).getPropertyValue("--preview-height"));
    const extra = parseFloat(body.style.getPropertyValue("--issue-code-space")) || 0;
    toggle.hidden = !body.clientHeight || body.scrollHeight <= limit + extra;
  }
  const sizes = new ResizeObserver(changes => {
    for (const { target } of changes) {
      measure(target);
      if (target.matches("pre")) measure(target.closest(".render-content"));
    }
  });
  function preview(body, id) {
    if (previews.has(body)) return;
    if (!body.id) body.id = id;
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "theme-control button theme-control-small issue-preview-toggle";
    toggle.hidden = true;
    toggle.setAttribute("aria-controls", body.id);
    previews.set(body, toggle);
    const expand = expanded => {
      body.classList.toggle("issue-preview-collapsed", !expanded);
      toggle.setAttribute("aria-expanded", String(expanded));
      toggle.textContent = expanded ? toolbar.dataset.collapse : toolbar.dataset.expand;
    };
    expand(false);
    body.after(toggle);
    toggle.addEventListener("click", () => expand(toggle.getAttribute("aria-expanded") !== "true"));
    sizes.observe(body);
  }
  function revealContent(target) {
    for (let node = target; node && node !== timeline; node = node.parentElement) {
      const toggle = previews.get(node);
      if (toggle && node.classList.contains("issue-preview-collapsed")) toggle.click();
    }
  }
  timeline.addEventListener("focusin", event => {
    if (!event.target.matches(".issue-preview-toggle")) revealContent(event.target);
  });

  // The web issue view loads the whole conversation in creation order. Keep that order independently of
  // the displayed sort and of new rows that Forgejo adds immediately before #insert-timeline.
  const observer = new MutationObserver(refresh);
  function refresh() {
    observer.disconnect();
    const rows = entries();
    const present = new Set(rows);
    const known = new Set(history);
    history = history.filter(row => present.has(row)).concat(rows.filter(row => !known.has(row)));
    const order = ordered(newestFirst);
    if (order.some((row, index) => row !== rows[index])) end.before(...order);
    if (composer) {
      const anchor = newestFirst ? toolbar : end;
      if (anchor.nextElementSibling !== composer) anchor.after(composer);
    }
    toolbar.hidden = false;
    for (const trigger of triggers) {
      trigger.hidden = false;
      trigger.disabled = rows.length === 0;
    }
    toolbar.querySelector(".issue-sort").hidden = rows.length === 0;
    timeline.setAttribute("data-focused-timeline", "");
    listReferences();
    groupEvents(order);
    for (const row of rows) {
      const body = row.querySelector(".comment-body .render-content");
      if (!body) continue;
      body.querySelectorAll("pre").forEach((pre, index) => preview(pre, body.id + "-code-" + index));
      preview(body);
    }
    if (activity.open) renderActivity();
    for (const [body, toggle] of previews) {
      if (!timeline.contains(body)) {
        sizes.unobserve(body);
        body.classList.remove("issue-preview-collapsed");
        body.style.removeProperty("--issue-code-space");
        toggle.remove();
        previews.delete(body);
      }
    }
    observer.observe(timeline, { childList: true });
  }
  sortMenu(toolbar, newest => {
    newestFirst = newest;
    refresh();
  });
  function reveal() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !timeline.contains(target)) return;
    revealContent(target);
    const row = target.closest("[data-timeline-kind]");
    if (row) row.dataset.revealed = "";
    target.scrollIntoView({ block: "center" });
  }
  refresh();
  window.addEventListener("hashchange", reveal);
  reveal();
})();
