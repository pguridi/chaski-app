import { ask } from "@tauri-apps/plugin-dialog";
import i18n from "../i18n";

/** Asks with a native alert before something is deleted for good. */
export function confirmDelete(title: string, message: string): Promise<boolean> {
  return ask(message, {
    title,
    kind: "warning",
    okLabel: i18n.t("common:delete"),
    cancelLabel: i18n.t("common:cancel"),
  });
}
