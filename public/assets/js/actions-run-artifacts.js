// GitHub's wording for the Actions run summary's artifacts table; the run page builds the table and uses this for it.
window.themeActionsArtifacts = (() => {
  const UNITS = ["KB", "MB", "GB", "TB"];

  // GitHub's sizes: whole bytes below 1 KB, otherwise 1024-based units with three significant digits and no trailing
  // zeros, such as "312 Bytes", "448 KB" or "3.79 MB".
  const formatSize = bytes => {
    if (bytes < 1024) return `${bytes} ${bytes === 1 ? "Byte" : "Bytes"}`;
    let value = bytes / 1024;
    let unit = 0;
    while (value >= 1024 && unit < UNITS.length - 1) {
      value /= 1024;
      unit++;
    }
    return `${Number(value.toPrecision(3))} ${UNITS[unit]}`;
  };

  return { formatSize };
})();
