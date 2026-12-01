// Material file icons for the file list and the source tree, off unless an admin or a user stylesheet sets
// --custom-file-icons: 1 on :root. Off, this is all a page loads. On, it imports the resolver (file-icon.js) and the
// mapping the build generates (mapping.js), whose URLs the template gives with their content versions.
(() => {
  const { module, mapping, icons } = document.currentScript.dataset;
  if (Number(getComputedStyle(document.documentElement).getPropertyValue("--custom-file-icons").trim()) !== 1) return;
  Promise.all([import(module), import(mapping)]).then(([{ start }, { default: table }]) =>
    start(document, table, icons)
  );
})();
