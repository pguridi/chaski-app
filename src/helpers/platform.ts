import { platform } from "@tauri-apps/plugin-os";

/** macOS draws its own window frame and controls (see tauri.macos.conf.json). */
export const isMacOS: boolean = (() => {
  try {
    return platform() === "macos";
  } catch {
    return false;
  }
})();
