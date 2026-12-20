import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { isMacOS } from "../helpers/platform";

/** Whether the window is in full screen. Only followed on macOS; elsewhere it stays false. */
export function useIsFullscreen(): boolean {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!isMacOS) return;
    const win = getCurrentWindow();
    const sync = () => win.isFullscreen().then(setIsFullscreen);
    sync();
    const unlisten = win.onResized(sync);
    return () => {
      unlisten.then((f) => f());
    };
  }, []);

  return isFullscreen;
}
