import ReactDOM from "react-dom/client";
import { HeroUIProvider } from "@heroui/react";
import "./main.css";
import "./i18n";
import { SettingsProvider } from "./SettingsContext";
import { KeybindingsProvider } from "./keyboard/KeybindingsProvider";
import SettingsWindow from "./components/SettingsWindow";

/** The Settings window of macOS (src-tauri/src/settings_window.rs). */
ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <HeroUIProvider disableAnimation>
    <SettingsProvider>
      <KeybindingsProvider>
        <SettingsWindow />
      </KeybindingsProvider>
    </SettingsProvider>
  </HeroUIProvider>,
);
