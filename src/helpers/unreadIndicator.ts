import { useSyncExternalStore } from "react";
import { announceSettings, onSettingsChanged } from "./settingsSync";

const KEY = "SHOW_UNREAD_COUNT";
const EVENT = "unread-indicator-change";

export function getShowUnreadCount(): boolean {
  return localStorage.getItem(KEY) === "true";
}

function store(value: boolean) {
  localStorage.setItem(KEY, value.toString());
  window.dispatchEvent(new Event(EVENT));
}

export function setShowUnreadCount(value: boolean) {
  store(value);
  announceSettings({ showUnreadCount: value });
}

onSettingsChanged(({ showUnreadCount }) => {
  if (showUnreadCount !== undefined) store(showUnreadCount);
});

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function useShowUnreadCount(): boolean {
  return useSyncExternalStore(subscribe, getShowUnreadCount);
}
