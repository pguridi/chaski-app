import { emit, listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { Settings } from "../SettingsContext";
import type { Bindings } from "../keyboard/keybindings";

const EVENT = "settings://changed";

/**
 * The settings that both windows show or use. They are stored in the database (font and
 * reading), settings.json and localStorage; this is how a change reaches the other window.
 */
export interface SharedSettings extends Settings {
  showUnreadCount: boolean;
  closeToTray: boolean;
  discoverConsent: boolean;
  keyboardEnabled: boolean;
  bindings: Bindings;
}

interface Change {
  from: string;
  settings: Partial<SharedSettings>;
}

/** Call this after a change by the user. The window that made it still has to store it. */
export function announceSettings(settings: Partial<SharedSettings>) {
  const change = async () => emit(EVENT, { from: getCurrentWindow().label, settings } satisfies Change);
  change().catch(console.error);
}

/** Runs the handler for changes made in another window. */
export function onSettingsChanged(handler: (settings: Partial<SharedSettings>) => void): () => void {
  const unlisten = listen<Change>(EVENT, ({ payload }) => {
    if (payload.from !== getCurrentWindow().label) handler(payload.settings);
  });
  unlisten.catch(() => {});
  return () => void unlisten.then((f) => f()).catch(() => {});
}
