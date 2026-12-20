import React, { useEffect } from "react";
import { tinykeys } from "tinykeys";
import { useRouter } from "@tanstack/react-router";
import { useAppContext } from "../AppContext";
import { ACTION_IDS, ActionId } from "./keybindings";
import { KeybindingsProvider, useKeybindings } from "./KeybindingsProvider";
import { focusZone, getActiveDialog, moveFocus, restoreFocus, scrollPage } from "./navigation";
import { hideHints, showHints } from "./hints";
import { closeWindow } from "../helpers/closeBehavior";

function isTextField(target: HTMLElement | null): boolean {
  if (!target) return false;
  // Switches, checkboxes and sliders are inputs too, but nothing is typed in them.
  if (target.matches('input[type="checkbox"], input[type="range"]')) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

/** Replaces the default filter of tinykeys, which ignores every input. */
function shouldIgnore(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.repeat || event.isComposing) return true;

  if (isTextField(event.target as HTMLElement | null)) return true;

  // An open menu or listbox owns the keyboard.
  return !!document.querySelector('[role="menu"], [role="listbox"]');
}

/** Actions that make sense inside an open dialog; the rest would act on the page behind it. */
const DIALOG_ACTIONS: ActionId[] = ["nav.next", "nav.prev", "scroll.down", "scroll.up", "hints.show"];

/** Runs the shortcuts of the main window. */
const KeyboardShortcuts: React.FC = () => {
  const { setSideBarOpen } = useAppContext();
  const router = useRouter();
  const { active, bindings } = useKeybindings();

  useEffect(() => {
    if (!active) hideHints();
  }, [active]);

  useEffect(() => {
    if (!active) return;

    const handlers: Record<ActionId, (event: KeyboardEvent) => void> = {
      "nav.next": () => moveFocus(1),
      "nav.prev": () => moveFocus(-1),
      "focus.sidebar": () => {
        setSideBarOpen(true);
        // Give the sidebar a moment to mount/show when it was collapsed.
        setTimeout(() => focusZone("sidebar"), 50);
      },
      "focus.main": () => focusZone("main"),
      "scroll.down": () => scrollPage(1),
      "scroll.up": () => scrollPage(-1),
      back: () => router.history.back(),
      "sidebar.toggle": () => setSideBarOpen((prev) => !prev),
      "hints.show": () => showHints(),
      "window.close": () => {
        closeWindow().catch(() => { });
      },
    };

    const map: Record<string, (event: KeyboardEvent) => void> = {};
    for (const id of ACTION_IDS) {
      for (const key of bindings[id]) {
        map[key] = (event) => {
          if (getActiveDialog() && !DIALOG_ACTIONS.includes(id)) return;
          // Space/Enter on a focused button or switch should keep pressing it.
          const target = event.target as HTMLElement | null;
          if (key.endsWith("Space") && target?.closest("button, input, [role='button']")) return;
          event.preventDefault();
          handlers[id](event);
        };
      }
    }

    return tinykeys(window, map, { ignore: shouldIgnore });
  }, [bindings, active, router]);

  // Escape leaves a focused text field so the navigation keys work again.
  // Runs in the capture phase and stops the event so the field itself never
  // sees it (clearable inputs would otherwise erase their value). While an
  // overlay is open it is left alone so popups and modals can close first.
  useEffect(() => {
    if (!active) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (!isTextField(target)) return;
      if (document.querySelector('[role="dialog"], [role="menu"], [role="listbox"]')) return;

      event.preventDefault();
      event.stopPropagation();
      target!.blur();
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [active]);

  // After navigating (e.g. back from an entry) the list is re-created: put the
  // focus back on the entry the user left, once it has rendered.
  useEffect(() => {
    if (!active) return;

    let frame = 0;
    const unsubscribe = router.subscribe("onResolved", () => {
      cancelAnimationFrame(frame);
      let attempts = 0;
      const tryRestore = () => {
        if (restoreFocus("main") || ++attempts > 30) return;
        frame = requestAnimationFrame(tryRestore);
      };
      frame = requestAnimationFrame(tryRestore);
    });

    return () => {
      cancelAnimationFrame(frame);
      unsubscribe();
    };
  }, [active, router]);

  return null;
};

export const KeyboardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <KeybindingsProvider>
    <KeyboardShortcuts />
    {children}
  </KeybindingsProvider>
);
