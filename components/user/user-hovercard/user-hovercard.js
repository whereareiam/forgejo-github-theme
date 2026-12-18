/*
 * GitHub's user hovercard. Forgejo shows no card for a user, so the theme draws one for the links that name a user in
 * a timeline, a list or a text: the name and the avatar of an author, a mention. The pointer opens it after 400ms over
 * the link, keyboard focus on the link at once, and it closes when the pointer or the focus leaves, or on Escape. It
 * is read from Forgejo's API, which answers without a token for a public profile; a user that cannot be read, such as
 * a private one, gets no card. Reactions carry their own user list in a template next to the button. Opening one
 * instantiates that list without requesting profiles.
 */
(() => {
  const words = document.currentScript.dataset;
  // Forgejo's translated issue and pull request events link the author without the wording add-on's .author class.
  const selector =
    ".issue-meta-event a, a.author, a.author-wrapper, a.mention, a.avatar, a.timeline-avatar, a.inline-timeline-avatar, [data-reaction-users]";
  const prefix = window.config?.appSubUrl ?? "";
  const profiles = new Map();
  let card = null;
  let trigger = null;
  let shown = null;
  let showTimer = 0;
  let hideTimer = 0;

  // A link to /{name}, which is what names a user (Forgejo's API says whether there is one).
  const username = link => {
    const path = link.pathname;
    const name = path.startsWith(`${prefix}/`) ? path.slice(prefix.length + 1) : "";
    return name && !name.includes("/") ? decodeURIComponent(name) : null;
  };

  // A profile that does not exist or is not visible stays cached as null; a failed request is tried again later.
  const profile = name => {
    if (!profiles.has(name)) {
      profiles.set(
        name,
        fetch(`${prefix}/api/v1/users/${encodeURIComponent(name)}`, { headers: { Accept: "application/json" } })
          .then(response => (response.ok ? response.json() : null))
          .catch(() => {
            profiles.delete(name);
            return null;
          })
      );
    }
    return profiles.get(name);
  };

  const element = (tag, className, ...children) => {
    const node = document.createElement(tag);
    node.className = className;
    node.append(...children.filter(Boolean));
    return node;
  };

  const text = (tag, className, value) => value && element(tag, className, value);

  const pin = () => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute(
      "d",
      "m12.596 11.596-3.535 3.536a1.5 1.5 0 0 1-2.122 0l-3.535-3.536a6.5 6.5 0 1 1 9.192-9.193 6.5 6.5 0 0 1 0 9.193Zm-1.06-8.132v-.001a5 5 0 1 0-7.072 7.072L8 14.07l3.536-3.534a5 5 0 0 0 0-7.072ZM8 9a2 2 0 1 1-.001-3.999A2 2 0 0 1 8 9Z"
    );
    svg.append(path);
    return svg;
  };

  // Forgejo words a count by plural forms only through its templates, so the page carries the wording for these numbers
  // ("5 followers"). Between them they take every plural form that a language Forgejo ships has for a whole number
  // (Arabic's zero, one, two, few 3 to 10, many 11 to 99 and other from 100; French's many for millions; the Slavic
  // few and many), so a count is worded as the first of them that Intl.PluralRules gives the same form, with its
  // number put in.
  const samples = [0, 1, 2, 3, 5, 11, 100, 1000000];

  const counted = (value, key) => {
    const lang = document.documentElement.lang || undefined;
    const rules = new Intl.PluralRules(lang);
    const sample = samples.find(number => rules.select(number) === rules.select(value)) ?? 1;
    const wording = words[`${key}-${sample}`] ?? "";
    const number = new Intl.NumberFormat(lang).format(value);
    const index = wording.indexOf(String(sample));
    const label = element("span", "theme-user-hovercard-count");
    if (index < 0) label.append(wording);
    else
      label.append(
        wording.slice(0, index),
        element("strong", "", number),
        wording.slice(index + String(sample).length)
      );
    return label;
  };

  const build = user => {
    const avatar = element("img", "theme-user-hovercard-avatar");
    avatar.src = user.avatar_url;
    avatar.alt = "";
    avatar.width = 64;
    avatar.height = 64;
    const name = element("a", "theme-user-hovercard-login", user.login);
    name.href = `${prefix}/${encodeURIComponent(user.login)}`;
    const heading = element(
      "div",
      "theme-user-hovercard-name",
      name,
      ...[user.full_name, user.pronouns && `· ${user.pronouns}`]
        .filter(Boolean)
        .map(value => element("span", "theme-user-hovercard-muted", value))
    );
    const location = user.location && element("div", "theme-user-hovercard-location", pin(), user.location);
    const card = element(
      "div",
      "theme-hovercard theme-user-hovercard",
      avatar,
      heading,
      text("div", "theme-user-hovercard-bio", user.description),
      location,
      element(
        "div",
        "theme-user-hovercard-counts",
        counted(user.followers_count ?? 0, "followers"),
        counted(user.following_count ?? 0, "following")
      )
    );
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", user.full_name || user.login);
    return card;
  };

  // Above the link when it fits, below otherwise, from the link's start, inside the window.
  const place = () => {
    const link = trigger.getBoundingClientRect();
    const size = card.getBoundingClientRect();
    const root = document.documentElement;
    const above = link.top - 8;
    const below = root.clientHeight - link.bottom - 8;
    const placeAbove = above >= size.height || (card.popover && above > below);
    if (card.popover) card.style.maxHeight = `${Math.max(above, below) - 8}px`;
    const top = placeAbove ? link.top - card.getBoundingClientRect().height - 8 : link.bottom + 8;
    const left = Math.max(8, Math.min(link.left, root.clientWidth - size.width - 8));
    card.style.top = `${top + window.scrollY}px`;
    card.style.left = `${left + window.scrollX}px`;
  };

  const hide = () => {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    card?.remove();
    card = null;
    trigger = null;
    shown = null;
  };

  const show = async link => {
    if (link === trigger) return clearTimeout(hideTimer);
    if (!link.isConnected) return;
    if (link.hasAttribute("data-reaction-users")) {
      hide();
      trigger = link;
      card = link.nextElementSibling.content.firstElementChild.cloneNode(true);
      // Keep profile links next in Tab order and out of clipping containers, including code review threads.
      link.after(card);
      card.showPopover();
      return place();
    }
    const name = username(link);
    if (!name) return;
    // The avatar and the name of one user sit side by side: the card they share moves to the link that is reached.
    if (card && name === shown) {
      clearTimeout(hideTimer);
      trigger = link;
      return place();
    }
    hide();
    trigger = link;
    const user = await profile(name);
    if (trigger !== link || !user) return;
    card = build(user);
    shown = name;
    document.body.append(card);
    place();
  };

  const leave = () => {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 200);
  };

  document.addEventListener("pointerover", event => {
    if (event.pointerType === "touch") return;
    const link = event.target.closest?.(selector);
    if (card?.contains(event.target) || (link && link === trigger)) return clearTimeout(hideTimer);
    if (!link) return leave();
    if (shown && username(link) === shown) return show(link);
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    showTimer = setTimeout(() => show(link), 400);
  });
  document.addEventListener("pointerout", event => {
    if (!event.relatedTarget) leave();
  });
  document.addEventListener("click", event => {
    if (event.target.closest?.("[data-reaction-users]")) hide();
  });
  document.addEventListener("focusin", event => {
    if (card?.contains(event.target)) return clearTimeout(hideTimer);
    const link = event.target.closest?.(selector);
    if (link) show(link);
    else hide();
  });
  document.addEventListener("keydown", event => {
    // Forgejo looks up reactions by their anchor element, which has no native button activation.
    if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-reaction-users]:not(.disabled)")) {
      event.preventDefault();
      if (!event.repeat) event.target.click();
      return;
    }
    if (event.key !== "Escape" || !card) return;
    if (card.contains(document.activeElement)) trigger.focus();
    hide();
  });
})();
