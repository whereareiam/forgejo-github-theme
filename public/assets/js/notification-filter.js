// Forgejo replaces the inbox on status changes and live updates. Keep the local filter across those replacements.
(() => {
  const parent = document.getElementById("notification_div")?.parentElement;
  if (!parent) return;
  let query = "";
  const filter = page => {
    const input = page.querySelector("#notification-filter");
    if (!input) return;
    if (input.value !== query) input.value = query;
    const terms = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    // Forgejo's bulk action covers the entire inbox, including rows outside this page.
    const all = page.querySelector("[data-notifications-all]");
    if (all) all.hidden = terms.length > 0;
    let matches = 0;
    for (const row of page.querySelectorAll(".notifications-item")) {
      const text = row.querySelector(".notifications-link").textContent.toLocaleLowerCase();
      row.hidden = !terms.every(term => text.includes(term));
      if (!row.hidden) matches++;
    }
    page.querySelector(".notification-no-matches").hidden = matches > 0;
  };
  parent.addEventListener("input", event => {
    if (event.target.id !== "notification-filter") return;
    query = event.target.value;
    filter(event.target.closest("#notification_div"));
  });
  new MutationObserver(records => {
    for (const record of records)
      for (const node of record.addedNodes) if (node.id === "notification_div") filter(node);
  }).observe(parent, { childList: true });
})();
