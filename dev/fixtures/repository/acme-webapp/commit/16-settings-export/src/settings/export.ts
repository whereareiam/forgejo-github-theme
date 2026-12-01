import type { Settings } from "./SettingsPage";

const FILE_NAME = "webapp-settings.json";

export const exportSettings = (settings: Settings): void => {
  const blob = new Blob([JSON.stringify(settings, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = FILE_NAME;
  link.click();
  URL.revokeObjectURL(link.href);
};
