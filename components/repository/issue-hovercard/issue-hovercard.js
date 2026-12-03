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
  const address = /^(.+)\/(?:issues|pulls)\/(\d+)/;
  let source = null;

  // The card does not say which link opened it; the link the pointer or the focus reached last did.
  const remember = event => {
    source = event.target.closest?.("a.ref-issue") ?? source;
  };
  document.addEventListener("pointerover", remember, true);
  document.addEventListener("focusin", remember, true);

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
    const match = address.exec(source?.pathname ?? "");
    if (!match || "themeEnhanced" in card.dataset) return;
    card.dataset.themeEnhanced = "";
    const [, base, index] = match;
    try {
      const response = await fetch(`${base}/issues/${index}/info`, { headers: { Accept: "application/json" } });
      if (!response.ok) return;
      const issue = await response.json();
      const html = issue.body ? await render(base, issue.body) : "";
      const [header, title, description, labels] = card.children;
      header.querySelector("small").replaceChildren(...repository(issue, base));
      stateLabel(title.querySelector("svg"), issue);
      if (html) {
        const rendered = document.createElement("div");
        rendered.className = "theme-hovercard-body markdown";
        rendered.innerHTML = html;
        description.replaceWith(rendered);
      }
      pills(labels);
      source?._tippy?.popperInstance?.update();
    } catch {
      /* The card stays as Forgejo wrote it. */
    }
  };

  new MutationObserver(records => {
    for (const record of records)
      for (const node of record.addedNodes) {
        const card = node.matches?.(popup) ? node : node.querySelector?.(popup);
        if (card) enhance(card);
      }
  }).observe(document.body, { childList: true, subtree: true });
})();
