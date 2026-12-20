import { useEffect, useRef, useSyncExternalStore } from "react";
import { isMacOS } from "./platform";

/** Commands of the menu bar whose action lives in a component that may not be on screen. */
export type MenuCommand = "find" | "reload" | "importOpml" | "exportOpml" | "addAccount";

const handlers = new Map<MenuCommand, () => void>();
const listeners = new Set<() => void>();
let available = "";

function notify() {
  available = Array.from(handlers.keys()).sort().join(" ");
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Offers an action to the menu bar while the component is mounted. Without a handler the item is disabled. */
export function useMenuCommand(command: MenuCommand, handler: (() => void) | null) {
  const latest = useRef(handler);
  latest.current = handler;
  const enabled = isMacOS && handler !== null;

  useEffect(() => {
    if (!enabled) return;
    const run = () => latest.current?.();
    handlers.set(command, run);
    notify();
    return () => {
      if (handlers.get(command) !== run) return;
      handlers.delete(command);
      notify();
    };
  }, [command, enabled]);
}

export function useAvailableMenuCommands(): MenuCommand[] {
  return useSyncExternalStore(subscribe, () => available).split(" ") as MenuCommand[];
}

export function runMenuCommand(command: MenuCommand) {
  handlers.get(command)?.();
}
