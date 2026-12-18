// Refined GitHub's file-age-color for the file list: a date from the last 2,000,000,000 ms (about 23 days) gets one of
// ten steps from orange (newest) to the column's muted colour, a date older than four months is dimmed to 0.8 and one
// older than a year to 0.6. This sets each date's --theme-file-age-heat (the share of orange) and --theme-file-age-dim
// (the opacity taken off); repo-file-age.css applies them only while --custom-file-age-color is 1.
(() => {
  const table = document.getElementById("repo-files-table");
  if (!table) return;
  const range = 2_000_000_000;
  const month = 30 * 24 * 60 * 60 * 1000;
  // Each date's age is taken once, when it appears; a later page load or folder shows a newer one.
  const ages = new WeakMap();

  function heat(datetime) {
    const age = Date.now() - Date.parse(datetime);
    if (!Number.isFinite(age)) return null;
    if (age > 4 * month) return { share: "0%", dim: age > 12 * month ? "0.4" : "0.2" };
    // Step 1 (newest) to 10 (oldest), as Refined GitHub's heat index: the age's place in the range, floored to tenths.
    const step = Math.max(1, 10 - Math.floor(Math.max(0, Math.min(1, (range - age) / range)) * 10));
    // Refined GitHub's heat map: each step takes 10% of the orange away, and the last step has none.
    return { share: step === 10 ? "0%" : `${110 - step * 10}%`, dim: "0" };
  }

  function set(element, name, value) {
    if (element.style.getPropertyValue(name) !== value) element.style.setProperty(name, value);
  }

  // Forgejo's relative-time owns the localized timestamp and refreshes it when the commit changes.
  // Give the browser a native title on the text-sized hover target, as GitHub does for file dates.
  function showTimestamp(time) {
    const timestamp = time.dataset.tooltipContent;
    if (!timestamp) return;
    const current = time.parentElement;
    const existing = current.classList.contains("repo-file-time");
    if (existing && current.title === timestamp) return;
    const label = document.createElement("span");
    label.className = "repo-file-time";
    label.title = timestamp;
    const target = existing ? current : time;
    target.replaceWith(label);
    label.append(time);
  }

  function paint() {
    for (const time of table.querySelectorAll(".gitea-github-theme-latest-time relative-time")) showTimestamp(time);
    for (const time of table.querySelectorAll(".repo-file-cell.age [datetime]")) {
      showTimestamp(time);
      const datetime = time.getAttribute("datetime");
      let age = ages.get(time);
      if (age?.datetime !== datetime) {
        age = { datetime, heat: heat(datetime) };
        ages.set(time, age);
      }
      if (!age.heat) continue;
      set(time, "--theme-file-age-heat", age.heat.share);
      set(time, "--theme-file-age-dim", age.heat.dim);
    }
  }

  // Forgejo loads missing commits into the list with an htmx morph, which adds dates and, for the dates already shown,
  // replaces their attributes with the server's, style included. Paint again after each change; a date painted
  // already is left as it is, so this settles after one round.
  new MutationObserver(paint).observe(table, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["datetime", "style", "data-tooltip-content"],
  });
  paint();
})();
