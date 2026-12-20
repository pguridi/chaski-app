import { LogicalPosition } from "@tauri-apps/api/dpi";
import { Menu, type MenuOptions } from "@tauri-apps/api/menu";

/** The plain options of an item, not one that was already created. */
export type NativeMenuItem = Exclude<NonNullable<MenuOptions["items"]>[number], { rid: number }>;

export const separator: NativeMenuItem = { item: "Separator" };

/** Tauri takes the actions out of the items it is given, so it gets copies. */
export const copyItems = (items: NativeMenuItem[]): NativeMenuItem[] => items.map((item) => ({ ...item }));

let queue: Promise<unknown> = Promise.resolve();

/**
 * Runs menu calls one at a time. Tauri holds the lock of the resource table while a menu is
 * open or being installed, and any other menu call would wait for that lock on the main thread,
 * which is the one showing the menu: the app would freeze.
 */
export function queueMenuTask<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

/** Shows a native menu with its top left corner at a point of the window, and frees it once closed. */
export function popupMenu(items: NativeMenuItem[], x: number, y: number): Promise<void> {
  return queueMenuTask(async () => {
    const menu = await Menu.new({ items: copyItems(items) });
    try {
      await menu.popup(new LogicalPosition(x, y));
    } finally {
      // The chosen item is reported after the menu closes, and closing the menu drops its handlers.
      setTimeout(() => queueMenuTask(() => menu.close()).catch(console.error), 1000);
    }
  }).catch(console.error);
}

/** Opens a native menu under the button that was pressed. */
export function popupMenuBelow(button: Element, items: NativeMenuItem[]): Promise<void> {
  const rect = button.getBoundingClientRect();
  return popupMenu(items, rect.left, rect.bottom + 4);
}

/** Replaces the context menu of the web view. */
export function openContextMenu(
  event: Pick<MouseEvent, "preventDefault" | "clientX" | "clientY">,
  items: NativeMenuItem[],
): Promise<void> {
  event.preventDefault();
  // WebKit selects the word under the pointer on a right click.
  window.getSelection()?.removeAllRanges();
  return popupMenu(items, event.clientX, event.clientY);
}
