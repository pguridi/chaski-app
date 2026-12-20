import { useTranslation } from "react-i18next";
import { useAppContext } from "../AppContext";
import { NativeMenuItem, separator } from "../helpers/nativeMenu";

/** How the entry lists are shown, for the View menu and for the list settings button. */
export function useListMenuItems(): NativeMenuItem[] {
  const { t } = useTranslation("menu");
  const {
    entriesLayout,
    handleSetEntriesLayout,
    entriesOrder,
    handleSetEntriesOrder,
    showReadEntries,
    handleSetShowReadEntries,
    showHiddenEntries,
    handleSetShowHiddenEntries,
  } = useAppContext();

  const check = (text: string, checked: boolean, action: () => void): NativeMenuItem => ({ text, checked, action });

  return [
    check(t("asList"), entriesLayout === "list", () => handleSetEntriesLayout("list")),
    check(t("asCompact"), entriesLayout === "compact", () => handleSetEntriesLayout("compact")),
    check(t("asGrid"), entriesLayout === "grid", () => handleSetEntriesLayout("grid")),
    separator,
    check(t("newestFirst"), entriesOrder === "desc", () => handleSetEntriesOrder("desc")),
    check(t("oldestFirst"), entriesOrder === "asc", () => handleSetEntriesOrder("asc")),
    separator,
    check(t("showRead"), showReadEntries, () => handleSetShowReadEntries(!showReadEntries)),
    check(t("showHidden"), showHiddenEntries, () => handleSetShowHiddenEntries(!showHiddenEntries)),
  ];
}
