(() => {
  // GitHub's sticky header of an issue or pull request (issue-sticky.tmpl): the bar shows while the anchor, where the
  // page's header ends, is above the window, and hides again once the header scrolls back into view. An
  // IntersectionObserver reports only those crossings, so nothing runs while the page scrolls in between.
  const anchor = document.querySelector("[data-theme-issue-sticky-anchor]");
  const bars = document.querySelectorAll("[data-theme-issue-sticky]");
  if (!anchor || !bars.length || typeof IntersectionObserver === "undefined") return;
  new IntersectionObserver(([entry]) => {
    const passed = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    for (const bar of bars) bar.hidden = !passed;
  }).observe(anchor);
})();
