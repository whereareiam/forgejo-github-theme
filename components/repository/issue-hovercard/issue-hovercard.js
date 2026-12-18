/*
 * GitHub's issue hovercard from Forgejo's own card. Forgejo's ContextPopup.vue shows the card for a link to an issue or
 * pull request (a.ref-issue) in a tippy box and writes it as #issue-info-popup, once the data has arrived, in four
 * parts: "repository on date" as one text node, the state icon and the title, the description as cut-off raw markdown
 * and the labels. The card is observed as it is added, the issue read again from the same /info address, and the parts
 * replaced in place, so the theme stylesheet's rules for the card (styles/components/issues/issue_hovercard.ts) keep
 * applying: the repository as a link, the state with its word, the date as GitHub writes it, the description rendered
 * by Forgejo's markup endpoint, and the labels as the theme's pill. When something fails the card stays as Forgejo
 * wrote it.
 */
(() => {
  const words = document.currentScript.dataset;
  const popup = "#issue-info-popup";
  const markdownLink = ":is(.markup, .markdown) a.ref-issue[href]:not(.ref-external-issue)";
  const timelineState = '.ui.timeline > [data-timeline-kind="reference"] > .detail a[href] > .issue-reference-state';
  const states = new Map();

  // Forgejo shares one number sequence between issues and PRs. Even a PR can be linked as /issues/N.
  function reference(link) {
    if (!link || link.classList.contains("ref-external-issue")) return;
    const url = URL.parse(link.href, location.href);
    if (url?.origin !== location.origin) return;
    const match = /^(.+)\/(?:issues|pulls)\/(\d+)\/?$/.exec(url.pathname);
    if (!match) return;
    const [, base, index] = match;
    return { base, index, key: base.toLowerCase() + "/" + index };
  }

  function decorate(link) {
    const status = states.get(reference(link)?.key);
    if (!status) return;
    const current = link.querySelector(":scope > .theme-reference-status");
    if (current?.isEqualNode(status)) return;
    if (current) current.replaceWith(status.cloneNode(true));
    else link.prepend(status.cloneNode(true));
  }

  function remember(key, icon, label) {
    const status = document.createElement("span");
    status.className = "theme-reference-status";
    status.setAttribute("role", "img");
    status.setAttribute("aria-label", label);
    status.append(icon.cloneNode(true));
    states.set(key, status);
  }

  // Read only the original timeline events. Their copies in Activity and Mentioned in can be rebuilt on sort.
  function scan(root) {
    const statesBefore = states.size;
    const read = node => {
      const ref = reference(node.parentElement);
      const icon = node.querySelector("svg");
      if (ref && icon && !states.has(ref.key)) remember(ref.key, icon, node.getAttribute("aria-label"));
    };
    if (root.matches?.(timelineState)) read(root);
    for (const node of root.querySelectorAll(timelineState)) read(node);
    if (!states.size) return;
    if (root.matches?.(markdownLink)) decorate(root);
    const scope = states.size === statesBefore ? root : document;
    for (const link of scope.querySelectorAll(markdownLink)) decorate(link);
  }

  // Forgejo opens the card with tippy on the link, so the link carries the instance whose popper holds the card.
  const referenceOf = card =>
    [...document.querySelectorAll("a.ref-issue")].find(link => link._tippy?.popper.contains(card));

  const state = issue => {
    if (issue.pull_request?.merged) return words.stateMerged;
    if (issue.state === "closed") return words.stateClosed;
    return issue.pull_request?.draft ? words.stateDraft : words.stateOpen;
  };

  // "Dec 2", and "Dec 2, 2025" before this year, in the language of the page.
  const shortDate = value => {
    const date = new Date(value);
    const options = { month: "short", day: "numeric" };
    if (date.getFullYear() !== new Date().getFullYear()) options.year = "numeric";
    return date.toLocaleDateString(document.documentElement.lang || undefined, options);
  };

  const render = async (base, text) => {
    const body = new FormData();
    body.set("mode", "gfm");
    body.set("context", base);
    body.set("text", text);
    const response = await fetch(`${base}/markup`, {
      method: "POST",
      headers: { "X-Csrf-Token": window.config.csrfToken },
      body,
    });
    if (!response.ok) throw new Error(`markup ${response.status}`);
    return response.text();
  };

  const repository = (issue, base) => {
    const link = document.createElement("a");
    link.className = "theme-hovercard-repository";
    link.href = base;
    link.textContent = issue.repository.full_name;
    const values = { "{repository}": link, "{date}": shortDate(issue.created_at) };
    return words.repositoryOnDate
      .split(/(\{repository\}|\{date\})/)
      .filter(Boolean)
      .map(part => values[part] ?? part);
  };

  // The state icon becomes GitHub's state label: the icon and the word in one pill, which keeps the icon's classes
  // (its colour and, for a closed pull request, its icon) for the stylesheet.
  const stateLabel = (icon, issue) => {
    const label = document.createElement("span");
    label.className = `theme-hovercard-state ${[...icon.classList].filter(name => name !== "svg").join(" ")}`;
    icon.removeAttribute("class");
    icon.replaceWith(label);
    label.append(icon, state(issue));
  };

  // The labels as the theme's pill, which tints them in dark mode; Forgejo gave them as text on a solid colour.
  const pills = list => {
    for (const label of [...list.children]) {
      const pill = document.createElement("span");
      pill.className = "repository-label";
      pill.style.setProperty("--repository-label-color", label.style.backgroundColor);
      pill.style.setProperty("--repository-label-foreground", label.style.color);
      pill.innerHTML = label.innerHTML;
      label.replaceWith(pill);
    }
  };

  const enhance = async card => {
    const source = referenceOf(card);
    const match = reference(source);
    if (!match || "themeEnhanced" in card.dataset) return;
    card.dataset.themeEnhanced = "";
    const { base, index, key } = match;
    try {
      const response = await fetch(`${base}/issues/${index}/info`, { headers: { Accept: "application/json" } });
      if (!response.ok) return;
      const issue = await response.json();
      const [header, title, description, labels] = card.children;
      const icon = title.querySelector("svg");
      remember(key, icon, state(issue));
      for (const link of document.querySelectorAll(markdownLink)) decorate(link);
      const html = issue.body ? await render(base, issue.body) : "";
      header.querySelector("small").replaceChildren(...repository(issue, base));
      stateLabel(icon, issue);
      if (html) {
        const rendered = document.createElement("div");
        rendered.className = "theme-hovercard-body markdown";
        rendered.innerHTML = html;
        description.replaceWith(rendered);
      }
      pills(labels);
      source._tippy.popperInstance?.update();
    } catch {
      /* The card stays as Forgejo wrote it. */
    }
  };

  scan(document);
  new MutationObserver(records => {
    for (const record of records)
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1 || node.classList.contains("theme-reference-status")) continue;
        scan(node);
        const card = node.matches(popup) ? node : node.querySelector(popup);
        if (card) enhance(card);
      }
  }).observe(document.body, { childList: true, subtree: true });
})();
