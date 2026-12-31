(() => {
  // The header's two modal panels: the navigation drawer, and on phones the account menu behind the avatar.
  const mobile = matchMedia("(max-width: 767.98px)");

  const bind = (toggle, panel, opening, closing) => {
    if (!toggle || !panel || panel.dataset.ready) return;
    panel.dataset.ready = "true";

    toggle.addEventListener("click", () => {
      if (panel.open) return;
      opening?.();
      panel.showModal();
      toggle.setAttribute("aria-expanded", "true");
      document.documentElement.classList.add("navbar-drawer-open");
    });

    panel.querySelector(".navbar-drawer-close").addEventListener("click", () => panel.close());
    panel.addEventListener("keydown", event => {
      if (event.key !== "Tab") return;
      const items = [...panel.querySelectorAll("a[href], button, input, select, textarea, summary, [tabindex]")].filter(
        element => element.tabIndex >= 0 && !element.matches(":disabled") && element.getClientRects().length
      );
      const first = items[0];
      const last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    panel.addEventListener("close", () => {
      closing?.();
      toggle.setAttribute("aria-expanded", "false");
      document.documentElement.classList.remove("navbar-drawer-open");
      panel.querySelectorAll("details[open]").forEach(details => (details.open = false));
      toggle.focus();
    });

    // A modal dialog reports backdrop clicks on the dialog itself. Check both
    // ends of the gesture so dragging from the panel onto the backdrop is safe.
    const outside = event => {
      const rect = panel.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };
    let backdropPress = false;
    panel.addEventListener("pointerdown", event => {
      backdropPress = event.target === panel && outside(event);
    });
    panel.addEventListener("click", event => {
      if (backdropPress && event.target === panel && outside(event)) panel.close();
      backdropPress = false;
    });
    window.addEventListener("pagehide", () => {
      if (panel.open) panel.close();
    });
  };

  // The drawer opens on every width, like GitHub's. Custom navbar links only move into it on mobile, where the
  // navbar hides them; on desktop they stay in the navbar.
  const extraStart = document.getElementById("navbar-extra-links-start");
  const extraEnd = document.getElementById("navbar-extra-links-end");
  const extraSlot = document.getElementById("navbar-drawer-extra-links");
  const extraNodes = [];
  for (let node = extraStart?.nextSibling; node && node !== extraEnd; node = node.nextSibling) {
    extraNodes.push(node);
  }
  let movedExtras = false;
  bind(
    document.getElementById("navbar-drawer-toggle"),
    document.getElementById("navbar-drawer"),
    () => {
      movedExtras = mobile.matches && Boolean(extraSlot && extraEnd);
      if (!movedExtras) return;
      extraSlot.hidden = !extraNodes.some(node => node.nodeType === 1 || node.textContent.trim());
      extraSlot.append(...extraNodes);
    },
    () => {
      if (movedExtras) extraEnd.before(...extraNodes);
      movedExtras = false;
    }
  );

  // Turning a phone or widening the window brings back the desktop's avatar menu.
  const account = document.getElementById("navbar-account");
  bind(document.getElementById("navbar-account-toggle"), account);
  mobile.addEventListener("change", () => {
    if (!mobile.matches && account?.open) account.close();
  });
})();
