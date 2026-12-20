import { useEffect, useRef, useState } from "react";
import { useDisclosure } from "@heroui/react";
import { useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { invoke } from "@tauri-apps/api/core";
import { Menu, Submenu } from "@tauri-apps/api/menu";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useTranslation } from "react-i18next";
import { useAppContext } from "../AppContext";
import { MenuCommand, runMenuCommand, useAvailableMenuCommands } from "../helpers/menuCommands";
import { copyItems, NativeMenuItem, openContextMenu, queueMenuTask, separator } from "../helpers/nativeMenu";
import { useListMenuItems } from "../hooks/useListMenuItems";
import { getActiveDialog } from "../keyboard/navigation";
import FeedbackModal from "./FeedbackModal";

const WEBSITE = "https://github.com/a-chacon/chaski-app";
const MASTODON = "https://mastodon.social/@chaskiapp";
const BUY_ME_A_COFFEE = "https://buymeacoffee.com/achacon";

/** The menus of the bar. macOS looks after the Window and Help menus itself once it knows them. */
interface AppMenus {
  menus: MenuDefinition[];
  window: MenuDefinition;
  help: MenuDefinition;
}

interface MenuDefinition {
  text: string;
  items: NativeMenuItem[];
}

let installed: Menu | null = null;

function installAppMenu({ menus, window, help }: AppMenus) {
  return queueMenuTask(async () => {
    const copy = (menu: MenuDefinition) => ({ ...menu, items: copyItems(menu.items) });
    const windowMenu = await Submenu.new(copy(window));
    const helpMenu = await Submenu.new(copy(help));
    const menu = await Menu.new({ items: [...menus.map(copy), windowMenu, helpMenu] });
    const replaced = await menu.setAsAppMenu();
    await windowMenu.setAsWindowsMenuForNSApp();
    await helpMenu.setAsHelpMenuForNSApp();

    // Only the handles are closed here: the new menu keeps its submenus.
    for (const resource of [windowMenu, helpMenu, replaced, installed]) await resource?.close();
    installed = menu;
  });
}

/** The window may be closed to the tray, minimized or behind the Settings window. */
async function showWindow() {
  const win = getCurrentWindow();
  if (await win.isFocused()) return;
  await win.unminimize();
  await win.show();
  await win.setFocus();
}

/** Keeps the context menu of the web view (Reload and so on) to text fields and selected text. */
function useContextMenus() {
  const { t } = useTranslation("menu");

  useEffect(() => {
    const onContextMenu = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target as HTMLElement;

      const link = target.closest<HTMLAnchorElement>('a[href^="http"][target="_blank"]')?.href;
      if (link) {
        openContextMenu(event, [
          { text: t("openLink"), action: () => void openUrl(link).catch(console.error) },
          { text: t("copyLink"), action: () => void writeText(link).catch(console.error) },
        ]);
        return;
      }

      if (target.closest("input, textarea, [contenteditable]")) return;
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed && selection.containsNode(target, true)) return;
      event.preventDefault();
    };

    document.addEventListener("contextmenu", onContextMenu);
    return () => document.removeEventListener("contextmenu", onContextMenu);
  }, [t]);
}

/** The macOS menu bar, and the rules for context menus. */
export default function NativeMenus() {
  const { t } = useTranslation("menu");
  const { sideBarOpen, setSideBarOpen } = useAppContext();
  const navigate = useNavigate();
  const { history } = useRouter();
  const path = useRouterState({ select: (state) => state.location.pathname });
  const commands = useAvailableMenuCommands();
  const listItems = useListMenuItems();
  const feedbackModal = useDisclosure();
  const [isFullscreen, setIsFullscreen] = useState(false);
  // macOS toggles the check mark of the chosen item by itself: installing the menu again corrects it.
  const [revision, setRevision] = useState(0);
  useContextMenus();

  useEffect(() => {
    const win = getCurrentWindow();
    const sync = () => win.isFullscreen().then(setIsFullscreen);
    sync();
    const unlisten = win.onResized(sync);
    return () => {
      unlisten.then((f) => f());
    };
  }, []);

  const onboarding = path === "/onboarding";

  const item = (text: string, action: () => void, accelerator?: string, enabled = true): NativeMenuItem => ({
    text,
    accelerator,
    enabled: enabled && !onboarding,
    action: async () => {
      await showWindow();
      // An open dialog has to be answered first.
      if (!getActiveDialog()) action();
    },
  });
  const command = (text: string, id: MenuCommand, accelerator?: string) =>
    item(text, () => runMenuCommand(id), accelerator, commands.includes(id));

  const link = (text: string, url: string): NativeMenuItem => ({
    text,
    action: () => void openUrl(url).catch(console.error),
  });

  const appMenus: AppMenus = {
    menus: [
      {
        text: "Chaski",
        items: [
          { text: t("about"), item: { About: { credits: t("aboutCredits") } } },
          separator,
          {
            text: t("settings"),
            accelerator: "Cmd+,",
            enabled: !onboarding,
            action: () => void invoke("open_settings_window").catch(console.error),
          },
          separator,
          { text: t("services"), item: "Services" },
          separator,
          { text: t("hideApp"), item: "Hide" },
          { text: t("hideOthers"), item: "HideOthers" },
          { text: t("showAll"), item: "ShowAll" },
          separator,
          { text: t("quit"), item: "Quit" },
        ],
      },
      {
        text: t("file"),
        items: [
          item(t("followSource"), () => navigate({ to: "/new_feed" }), "Cmd+N"),
          command(t("addAccount"), "addAccount"),
          separator,
          command(t("importOpml"), "importOpml"),
          command(t("exportOpml"), "exportOpml"),
          separator,
          { text: t("closeWindow"), item: "CloseWindow" },
        ],
      },
      {
        text: t("edit"),
        items: [
          { text: t("undo"), item: "Undo" },
          { text: t("redo"), item: "Redo" },
          separator,
          { text: t("cut"), item: "Cut" },
          { text: t("copy"), item: "Copy" },
          { text: t("paste"), item: "Paste" },
          { text: t("selectAll"), item: "SelectAll" },
          separator,
          command(t("find"), "find", "Cmd+F"),
        ],
      },
      {
        text: t("view"),
        items: [
          ...listItems.map((entry) =>
            "checked" in entry
              ? {
                  ...entry,
                  enabled: !onboarding,
                  action: (id: string) => {
                    entry.action?.(id);
                    setRevision((n) => n + 1);
                  },
                }
              : entry,
          ),
          separator,
          command(t("reload"), "reload", "Cmd+R"),
          separator,
          item(t(sideBarOpen ? "hideSidebar" : "showSidebar"), () => setSideBarOpen((open) => !open), "Ctrl+Cmd+S"),
          { text: t(isFullscreen ? "exitFullScreen" : "enterFullScreen"), item: "Fullscreen" },
        ],
      },
      {
        text: t("go"),
        items: [
          item(t("back"), () => history.back(), "Cmd+[", history.canGoBack()),
          separator,
          item(t("allEntries"), () => navigate({ to: "/" }), "Cmd+1"),
          item(t("readLater"), () => navigate({ to: "/read_later" }), "Cmd+2"),
        ],
      },
    ],
    window: {
      text: t("window"),
      items: [
        { text: t("minimize"), item: "Minimize" },
        { text: t("zoom"), item: "Maximize" },
        separator,
        { text: t("mainWindow"), accelerator: "Cmd+0", action: () => void showWindow() },
        separator,
        { text: t("bringAllToFront"), item: "BringAllToFront" },
      ],
    },
    help: {
      text: t("help"),
      items: [
        link(t("website"), WEBSITE),
        link(t("followMastodon"), MASTODON),
        link(t("buyMeCoffee"), BUY_ME_A_COFFEE),
        separator,
        item(t("feedback"), feedbackModal.onOpen),
        item(t("viewLogs"), () => navigate({ to: "/logs" })),
      ],
    },
  };

  const latest = useRef(appMenus);
  latest.current = appMenus;
  // Leaves the actions out: they do not depend on anything that is not shown.
  const shown = JSON.stringify(appMenus);

  useEffect(() => {
    installAppMenu(latest.current).catch(console.error);
  }, [shown, revision]);

  return <FeedbackModal isOpen={feedbackModal.isOpen} onOpenChange={feedbackModal.onOpenChange} />;
}
