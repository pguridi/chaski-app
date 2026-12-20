import { getCurrentWindow } from "@tauri-apps/api/window";
import { announceSettings, onSettingsChanged } from "./settingsSync";

const KEY = "CLOSE_TO_TRAY";

export function getCloseToTray(): boolean {
  return localStorage.getItem(KEY) !== "false";
}

export function setCloseToTray(value: boolean) {
  localStorage.setItem(KEY, value.toString());
  announceSettings({ closeToTray: value });
}

onSettingsChanged(({ closeToTray }) => {
  if (closeToTray !== undefined) localStorage.setItem(KEY, closeToTray.toString());
});

export async function closeWindow() {
  const win = getCurrentWindow();
  if (getCloseToTray()) {
    await win.hide();
  } else {
    await win.destroy();
  }
}

/**
 * The native close button and Cmd+W only emit a close request, which the Rust side
 * answers by hiding the window. Tauri then destroys it, which quits the app, unless
 * the event is prevented.
 */
export function quitOnCloseRequest() {
  return getCurrentWindow().onCloseRequested((event) => {
    if (getCloseToTray()) event.preventDefault();
  });
}
