import { createContext, useContext, useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { load } from "@tauri-apps/plugin-store";
import i18n from "./i18n";
import { ConfigurationInterface } from "./interfaces";
import { indexConfigurations, updateConfiguration } from "./helpers/configurationsData";
import { isMacOS, isMobilePlatform } from "./helpers/platform";
import { announceSettings, onSettingsChanged } from "./helpers/settingsSync";
import {
  AUTOMATIC,
  DEFAULT_SYSTEM_SETTINGS,
  isLanguage,
  onSystemSettingsChanged,
  readSystemSettings,
} from "./helpers/systemSettings";

export type ThemeMode = "system" | "light" | "dark";

/** The color, the text size and the language may be AUTOMATIC: they follow the system then. */
export interface Settings {
  themeColor: string;
  themeMode: ThemeMode;
  currentFont: string;
  fontSize: number | typeof AUTOMATIC;
  currentFontSpace: number;
  currentMarkAsReadOnHover: boolean;
  contentWidth: number;
  currentLanguage: string;
}

export interface SettingsContextInterface extends Settings {
  /** False until the stored settings were read. */
  settingsLoaded: boolean;
  /** The color and the mode that is in use, such as "blue-dark". */
  currentTheme: string;
  /** The size that is in use. */
  currentFontSize: number;
  handleSetThemeColor: (color: string) => void;
  handleSetThemeMode: (mode: ThemeMode) => void;
  handleSetCurrentFont: (font: string) => void;
  handleSetCurrentFontSize: (fontSize: Settings["fontSize"]) => void;
  handleSetCurrentFontSpace: (fontSpace: number) => void;
  handleSetMarkAsReadOnHover: (markAsRead: boolean) => void;
  handleSetContentWidth: (width: number) => void;
  handleSetCurrentLanguage: (language: string) => void;
}

const DEFAULTS: Settings = {
  themeColor: isMacOS ? AUTOMATIC : "orange",
  themeMode: "system",
  currentFont: "font-arial",
  fontSize: isMacOS ? AUTOMATIC : 16,
  currentFontSpace: 0,
  currentMarkAsReadOnHover: false,
  contentWidth: 768,
  currentLanguage: AUTOMATIC,
};

/** Where each setting is stored: a row of the configurations table, or a key of settings.json. */
const CONFIGURATIONS: Partial<Record<keyof Settings, string>> = {
  currentFont: "APP_FONT",
  fontSize: "APP_FONT_SIZE",
  currentFontSpace: "APP_FONT_SPACE",
  currentMarkAsReadOnHover: "MARK_AS_READ_ON_HOVER",
};
const STORE_KEYS: Partial<Record<keyof Settings, string>> = {
  themeColor: "theme-color",
  themeMode: "theme-mode",
  contentWidth: "content-width",
  currentLanguage: "app-language",
};

let configurations: ConfigurationInterface[] = [];

async function save(settings: Partial<Settings>) {
  for (const [key, value] of Object.entries(settings) as [keyof Settings, Settings[keyof Settings]][]) {
    const configuration = configurations.find((x) => x.name === CONFIGURATIONS[key]);
    const storeKey = STORE_KEYS[key];
    if (configuration) {
      await updateConfiguration({ ...configuration, value: value.toString() });
    } else if (storeKey) {
      const store = await load("settings.json", { autoSave: true });
      await store.set(storeKey, { value });
    }
  }
}

/** The first values come from the database. The dates differ once someone has picked another one. */
const isUntouched = (row: ConfigurationInterface) => row.updated_at === row.created_at;

async function readConfigurations(): Promise<Partial<Settings>> {
  configurations = await indexConfigurations();
  const row = (key: keyof Settings) => configurations.find((x) => x.name === CONFIGURATIONS[key]);

  const font = row("currentFont");
  const fontSize = row("fontSize");
  const fontSpace = row("currentFontSpace");
  const settings: Partial<Settings> = {
    currentMarkAsReadOnHover: row("currentMarkAsReadOnHover")?.value === "true",
  };
  if (font) settings.currentFont = font.value;
  if (fontSize) {
    const isAutomatic = fontSize.value === AUTOMATIC || (isMacOS && isUntouched(fontSize));
    settings.fontSize = isAutomatic ? AUTOMATIC : Number(fontSize.value);
  }
  if (fontSpace) settings.currentFontSpace = Number(fontSpace.value);

  if (isMacOS && font?.value === "font-arial" && isUntouched(font)) {
    settings.currentFont = "font-system";
    await save({ currentFont: "font-system" });
  }
  return settings;
}

async function readStore(): Promise<Partial<Settings>> {
  const store = await load("settings.json", { autoSave: true });
  const read = async <T,>(key: string) => (await store.get<{ value: T }>(key))?.value;

  const settings: Partial<Settings> = {
    contentWidth: (await read<number>("content-width")) ?? DEFAULTS.contentWidth,
    currentLanguage: (await read<string>("app-language")) ?? DEFAULTS.currentLanguage,
  };

  const themeColor = await read<string>("theme-color");
  const themeMode = await read<ThemeMode>("theme-mode");
  if (themeColor && themeMode) return { ...settings, themeColor, themeMode };

  // Migrate legacy `theme` value (e.g. "blue-dark") or fall back to defaults.
  const match = (await read<string>("theme"))?.match(/^(\w+)-(light|dark)$/);
  if (match) return { ...settings, themeColor: match[1], themeMode: match[2] as ThemeMode };
  return settings;
}

// Converts a HeroUI HSL CSS variable value like "0 0% 100%" to "#rrggbb"
function hslCssVarToHex(hsl: string): string {
  const [h, s, l] = hsl.split(' ').map(parseFloat);
  const sRatio = s / 100;
  const lRatio = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sRatio * Math.min(lRatio, 1 - lRatio);
  const f = (n: number) => lRatio - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

function updateAndroidBars(theme: string) {
  const androidBridge = (window as any).AndroidThemeBridge;
  if (!androidBridge) return;
  const isDark = theme.endsWith('-dark');
  // Read the background color HeroUI already injected as a CSS variable
  // and convert to hex so Android Color.parseColor() can handle it
  const hsl = getComputedStyle(document.body).getPropertyValue('--heroui-background').trim();
  const bgColor = hsl ? hslCssVarToHex(hsl) : (isDark ? '#000000' : '#ffffff');
  androidBridge.setTheme(isDark, bgColor);
}

const SettingsContext = createContext<SettingsContextInterface | undefined>(undefined);

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) throw new Error("useSettings must be used within a SettingsProvider");
  return context;
};

/** Reads, applies and stores the appearance, reading and language settings of a window. */
export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [system, setSystem] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [systemDark, setSystemDark] = useState<boolean>(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  const { themeColor, themeMode, currentFont, currentFontSpace, currentLanguage } = settings;
  const resolvedMode = themeMode === "system" ? (systemDark ? "dark" : "light") : themeMode;
  const currentTheme = `${themeColor === AUTOMATIC ? system.themeColor : themeColor}-${resolvedMode}`;
  const currentFontSize = settings.fontSize === AUTOMATIC ? system.textSize : settings.fontSize;
  const language = isLanguage(currentLanguage) ? currentLanguage : system.language;

  const apply = (changed: Partial<Settings>) => setSettings((current) => ({ ...current, ...changed }));

  const change = (changed: Partial<Settings>) => {
    apply(changed);
    announceSettings(changed);
    save(changed).catch(console.error);
  };

  useEffect(() => {
    Promise.allSettled([
      readConfigurations().then(apply),
      readStore().then(apply),
      readSystemSettings().then(setSystem),
    ]).then(() => setSettingsLoaded(true));
    const unlisten = [onSettingsChanged(apply), onSystemSettingsChanged(setSystem)];
    return () => unlisten.forEach((f) => f());
  }, []);

  useEffect(() => {
    document.body.classList.add(currentTheme);
    updateAndroidBars(currentTheme);
    return () => document.body.classList.remove(currentTheme);
  }, [currentTheme]);

  // Native dialogs use the window appearance, not the CSS theme.
  useEffect(() => {
    if (isMobilePlatform || !settingsLoaded) return;
    // null follows the system; a fixed value would also change prefers-color-scheme.
    getCurrentWindow()
      .setTheme(themeMode === "system" ? null : themeMode)
      .catch(console.error);
  }, [themeMode, settingsLoaded]);

  // Track OS color scheme changes (works in desktop webviews and Android WebView).
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    setSystemDark(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    document.body.classList.add(currentFont);
    // Each font class has a theme variable of the same name (main.css).
    document.documentElement.style.setProperty('--article-font', `var(--${currentFont})`);
    return () => document.body.classList.remove(currentFont);
  }, [currentFont]);

  useEffect(() => {
    document.documentElement.style.setProperty('--font-size-base', `${currentFontSize}px`);
    document.documentElement.style.setProperty('--letter-spacing', `${currentFontSpace}em`);
  }, [currentFontSize, currentFontSpace]);

  useEffect(() => {
    i18n.changeLanguage(language);
  }, [language]);

  return (
    <SettingsContext.Provider
      value={{
        ...settings,
        settingsLoaded,
        currentTheme,
        currentFontSize,
        // Both are stored, so that the legacy `theme` value is not read again.
        handleSetThemeColor: (color) => change({ themeColor: color, themeMode }),
        handleSetThemeMode: (mode) => change({ themeMode: mode, themeColor }),
        handleSetCurrentFont: (font) => font && change({ currentFont: font }),
        handleSetCurrentFontSize: (fontSize) => change({ fontSize }),
        handleSetCurrentFontSpace: (fontSpace) => change({ currentFontSpace: fontSpace }),
        handleSetMarkAsReadOnHover: (markAsRead) => change({ currentMarkAsReadOnHover: markAsRead }),
        handleSetContentWidth: (width) => change({ contentWidth: width }),
        handleSetCurrentLanguage: (language) => change({ currentLanguage: language }),
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};
