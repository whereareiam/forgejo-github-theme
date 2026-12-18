// Badge the instance's favicon for this pull request, using the same check results as the overview.
(() => {
  const { state, missingChecks } = document.currentScript.dataset;
  const failed = ["failure", "error", "warning"].includes(state);
  const pending = !failed && (state === "pending" || missingChecks !== undefined);
  if (!failed && !pending && state !== "success") return;

  const icon = document.head.querySelector('link[rel="icon"]');
  if (!icon) return;
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.addEventListener("load", () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 32;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0, 32, 32);

    // Cut a transparent gap around the glyph so the tab's own background shows through.
    context.globalCompositeOperation = "destination-out";
    context.beginPath();
    context.arc(24, 24, 11, 0, Math.PI * 2);
    context.fill();
    context.globalCompositeOperation = "source-over";

    const tone = failed ? "--color-red" : pending ? "--color-yellow" : "--color-green";
    const color = getComputedStyle(document.documentElement).getPropertyValue(tone);
    if (pending) {
      context.fillStyle = color;
      context.beginPath();
      context.arc(24, 24, 5, 0, Math.PI * 2);
      context.fill();
    } else {
      context.strokeStyle = color;
      context.lineWidth = 2.5;
      context.lineCap = context.lineJoin = "round";
      context.stroke(new Path2D(failed ? "M19 19l10 10M29 19 19 29" : "M17 24l5 5 9-10"));
    }

    const badge = document.createElement("link");
    badge.rel = "icon";
    badge.type = "image/png";
    badge.href = canvas.toDataURL();
    document.head.append(badge);
  });
  image.src = icon.href;
})();
