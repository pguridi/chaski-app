import { platform, version } from "@tauri-apps/plugin-os";

/** macOS draws its own window frame and controls (see tauri.macos.conf.json). */
export const isMacOS: boolean = (() => {
  try {
    return platform() === "macos";
  } catch {
    return false;
  }
})();

// The one switch for macOS-only styles.
if (isMacOS) {
  document.documentElement.dataset.platform = "macos";
  if (parseInt(version()) >= 26) document.documentElement.dataset.liquidGlass = "";
}
