import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { isMacOS } from "./platform";

/** The stored value of a setting that follows the system. */
export const AUTOMATIC = "system";

const LANGUAGES = ["en", "es"];

/** What the settings that follow the system stand for. Only macOS has a color and a text size to offer. */
export interface SystemSettings {
  themeColor: string;
  textSize: number;
  language: string;
}

export const isLanguage = (language: string) => LANGUAGES.includes(language);

const browserLanguage = navigator.language.split("-")[0];

export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  themeColor: "orange",
  textSize: 16,
  language: isLanguage(browserLanguage) ? browserLanguage : "en",
};

export async function readSystemSettings(): Promise<SystemSettings> {
  return isMacOS ? invoke<SystemSettings>("system_settings") : DEFAULT_SYSTEM_SETTINGS;
}

export function onSystemSettingsChanged(handler: (settings: SystemSettings) => void): () => void {
  const unlisten = listen<SystemSettings>("system-settings://changed", ({ payload }) => handler(payload));
  return () => void unlisten.then((f) => f());
}
