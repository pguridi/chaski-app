import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import { openUrl } from "@tauri-apps/plugin-opener";
import { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  updateEntry,
  updateEntryAsRead,
  updateEntryAsReadAndHide,
  updateEntryAsUnRead,
  updateEntryNotReadLater,
  updateEntryReadLater,
} from "../helpers/entriesData";
import { openContextMenu, separator } from "../helpers/nativeMenu";
import { isMacOS } from "../helpers/platform";
import { sanitizeUrl } from "../helpers/sanitizeUrl";
import { EntryInterface } from "../interfaces";

/** The context menu of an entry in a list, or undefined where the web view keeps its own. */
export function useEntryMenu(entry: EntryInterface, setEntry: (entry: EntryInterface) => void) {
  const { t } = useTranslation("menu");
  if (!isMacOS) return undefined;

  const apply = async (update: (entry: EntryInterface) => Promise<EntryInterface>) => {
    try {
      const updated = await update({ ...entry });
      setEntry({ ...entry, ...updated });
    } catch (error) {
      console.error("Failed to update entry:", error);
    }
  };

  return (event: MouseEvent) => {
    const link = sanitizeUrl(entry.link);
    openContextMenu(event, [
      {
        text: t("openInBrowser"),
        action: () => {
          apply(updateEntryAsRead);
          openUrl(link).catch(console.error);
        },
      },
      { text: t("copyLink"), action: () => void writeText(link).catch(console.error) },
      separator,
      entry.read
        ? { text: t("markAsUnread"), action: () => void apply(updateEntryAsUnRead) }
        : { text: t("markAsRead"), action: () => void apply(updateEntryAsRead) },
      entry.read_later
        ? { text: t("removeFromReadLater"), action: () => void apply(updateEntryNotReadLater) }
        : { text: t("addToReadLater"), action: () => void apply(updateEntryReadLater) },
      entry.hide
        ? { text: t("unhideEntry"), action: () => void apply((e) => updateEntry({ ...e, hide: 0 })) }
        : { text: t("hideEntry"), action: () => void apply(updateEntryAsReadAndHide) },
    ]);
  };
}
