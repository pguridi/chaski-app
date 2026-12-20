import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useTranslation } from "react-i18next";
import { useSettings } from "../SettingsContext";
import ContentWidthControl from "./ContentWidthControl";
import KeybindingsSettings from "./KeybindingsSettings";
import {
  AutostartSettings,
  CloseToTraySetting,
  DiscoverSetting,
  LanguageSetting,
  MarkAsReadSetting,
  TextPreview,
  TextSettings,
  UnreadCountSetting,
} from "./SettingsFields";
import ThemeSwitcher from "./ThemeSwitcher";

const PANE_EVENT = "settings://pane";
const PANE_KEY = "SETTINGS_PANE";

/** In the order of the toolbar, each with its SF Symbol. */
const PANES = [
  { id: "general", symbol: "gearshape" },
  { id: "appearance", symbol: "paintpalette" },
  { id: "reading", symbol: "textformat.size" },
  { id: "keyboard", symbol: "keyboard" },
] as const;

type PaneId = (typeof PANES)[number]["id"];

const isPane = (id: string | null): id is PaneId => PANES.some((pane) => pane.id === id);

const Group: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <section>
    <div data-settings-group>{children}</div>
  </section>
);

function Pane({ id }: { id: PaneId }) {
  switch (id) {
    case "general":
      return (
        <>
          <Group><LanguageSetting /></Group>
          <Group>
            <AutostartSettings />
            <CloseToTraySetting />
          </Group>
          <Group><DiscoverSetting /></Group>
        </>
      );
    case "appearance":
      return (
        <>
          <Group><ThemeSwitcher /></Group>
          <Group><UnreadCountSetting /></Group>
        </>
      );
    case "reading":
      return (
        <>
          <Group>
            <TextSettings />
            <ContentWidthControl />
            <TextPreview />
          </Group>
          <Group><MarkAsReadSetting /></Group>
        </>
      );
    case "keyboard":
      return <section><KeybindingsSettings /></section>;
  }
}

/** The panes of the Settings window. Their toolbar and the title are native. */
export default function SettingsWindow() {
  const { t } = useTranslation("configurations");
  const { settingsLoaded } = useSettings();
  const [pane, setPane] = useState<PaneId>(() => {
    const last = localStorage.getItem(PANE_KEY);
    return isPane(last) ? last : "general";
  });
  const content = useRef<HTMLElement>(null);

  useEffect(() => {
    const unlisten = getCurrentWindow().listen<PaneId>(PANE_EVENT, ({ payload }) => {
      localStorage.setItem(PANE_KEY, payload);
      setPane(payload);
    });
    return () => void unlisten.then((f) => f());
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) getCurrentWindow().close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const panes = PANES.map(({ id, symbol }) => ({ id, symbol, title: t(`panes.${id}`) }));
  const titles = panes.map(({ title }) => title).join();

  // The window follows the height of the pane, and stays hidden until the first call.
  useEffect(() => {
    const element = content.current;
    if (!element) return;
    const show = () =>
      invoke("show_settings_pane", { panes, selected: pane, height: element.offsetHeight }).catch(console.error);
    // Nothing is observed in a hidden window.
    show();
    const observer = new ResizeObserver(show);
    observer.observe(element);
    return () => observer.disconnect();
  }, [pane, titles, settingsLoaded]);

  if (!settingsLoaded) return null;

  return (
    <div className="h-full overflow-y-auto">
      <main ref={content} key={pane} aria-label={t(`panes.${pane}`)} className="px-5">
        <Pane id={pane} />
      </main>
    </div>
  );
}
