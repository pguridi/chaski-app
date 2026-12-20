import { platform } from "@tauri-apps/plugin-os";

/** macOS draws its own window frame and controls (see tauri.macos.conf.json). */
export const isMacOS: boolean = (() => {
  try {
    return platform() === "macos";
  } catch {
    return false;
  }
})();

// The macOS look in macos.css hangs from this attribute.
if (isMacOS) document.documentElement.dataset.platform = "macos";
