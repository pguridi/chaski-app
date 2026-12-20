import { platform, version } from "@tauri-apps/plugin-os";

const currentPlatform = (() => {
  try {
    return platform();
  } catch {
    return null;
  }
})();

/** macOS draws its own window frame and controls (see tauri.macos.conf.json). */
export const isMacOS = currentPlatform === "macos";

export const isMobilePlatform = currentPlatform === "android" || currentPlatform === "ios";

// The one switch for macOS-only styles.
if (isMacOS) {
  document.documentElement.dataset.platform = "macos";
  if (parseInt(version()) >= 26) document.documentElement.dataset.liquidGlass = "";
}
