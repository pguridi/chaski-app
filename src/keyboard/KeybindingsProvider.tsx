import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  ACTION_IDS,
  ActionId,
  Bindings,
  DEFAULT_BINDINGS,
  loadBindings,
  loadKeyboardEnabled,
  saveBindings,
  saveKeyboardEnabled,
} from "./keybindings";
import { isMobilePlatform } from "../helpers/platform";
import { announceSettings, onSettingsChanged } from "../helpers/settingsSync";

interface KeyboardContextType {
  /** Whether the user turned keyboard navigation on. Off by default. */
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
  /** False on mobile platforms, where keyboard navigation is not offered at all. */
  supported: boolean;
  /** Both of the above: the shortcuts work. */
  active: boolean;
  bindings: Bindings;
  addBinding: (action: ActionId, key: string) => void;
  removeBinding: (action: ActionId, key: string) => void;
  resetBindings: () => void;
}

const KeyboardContext = createContext<KeyboardContextType | undefined>(undefined);

export const useKeybindings = () => {
  const context = useContext(KeyboardContext);
  if (!context) throw new Error("useKeybindings must be used within a KeybindingsProvider");
  return context;
};

/** Holds the shortcuts without running them. */
export const KeybindingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [bindings, setBindings] = useState<Bindings>(DEFAULT_BINDINGS);
  const [enabled, setEnabledState] = useState(false);
  const supported = !isMobilePlatform;

  useEffect(() => {
    loadBindings().then(setBindings).catch(() => { });
    loadKeyboardEnabled().then(setEnabledState).catch(() => { });
    return onSettingsChanged((settings) => {
      if (settings.bindings) setBindings(settings.bindings);
      if (settings.keyboardEnabled !== undefined) setEnabledState(settings.keyboardEnabled);
    });
  }, []);

  const setEnabled = (next: boolean) => {
    setEnabledState(next);
    announceSettings({ keyboardEnabled: next });
    saveKeyboardEnabled(next);
  };

  const update = (next: Bindings) => {
    setBindings(next);
    announceSettings({ bindings: next });
    saveBindings(next);
  };

  const addBinding = (action: ActionId, key: string) => {
    const next = { ...bindings };
    // A key can only trigger one action: take it away from any other.
    for (const id of ACTION_IDS) {
      next[id] = next[id].filter((k) => k !== key);
    }
    next[action] = [...next[action], key];
    update(next);
  };

  const removeBinding = (action: ActionId, key: string) => {
    update({ ...bindings, [action]: bindings[action].filter((k) => k !== key) });
  };

  const resetBindings = () => update({ ...DEFAULT_BINDINGS });

  const value = useMemo(
    () => ({
      enabled,
      setEnabled,
      supported,
      active: supported && enabled,
      bindings,
      addBinding,
      removeBinding,
      resetBindings,
    }),
    [enabled, bindings],
  );

  return <KeyboardContext.Provider value={value}>{children}</KeyboardContext.Provider>;
};
