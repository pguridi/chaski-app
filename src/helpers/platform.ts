import { platform, version } from "@tauri-apps/plugin-os";

/** macOS draws its own window frame and controls (see tauri.macos.conf.json). */
export const isMacOS = platform() === "macos";

export const isMobilePlatform = ["android", "ios"].includes(platform());

// The one switch for macOS-only styles.
if (isMacOS) {
  document.documentElement.dataset.platform = "macos";
  if (parseInt(version()) >= 26) document.documentElement.dataset.liquidGlass = "";
}
