import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

const KEY = "SIDEBAR_WIDTH";
const MIN = 200;
const MAX = 360;

const clamp = (width: number) => Math.min(MAX, Math.max(MIN, Math.round(width)));
const applyWidth = (width: number) =>
  document.documentElement.style.setProperty("--sidebar-width", `${width}px`);

const storedWidth = () => clamp(Number(localStorage.getItem(KEY)) || 240);
// The sidebar can start collapsed, and then only its hover-reveal version needs the width.
applyWidth(storedWidth());

/** Divider between the sidebar and the content. The sidebar starts at the left window edge. */
const SidebarResizer: React.FC = () => {
  const { t } = useTranslation("titlebar");
  const [width, setWidth] = useState(storedWidth);

  useEffect(() => {
    applyWidth(width);
    localStorage.setItem(KEY, width.toString());
  }, [width]);

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t("resizeSidebar")}
      aria-valuenow={width}
      aria-valuemin={MIN}
      aria-valuemax={MAX}
      tabIndex={0}
      className="sidebar-resizer"
      onMouseDown={(e) => e.preventDefault()} // no text selection while dragging
      onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) setWidth(clamp(e.clientX));
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") setWidth(clamp(width - 10));
        if (e.key === "ArrowRight") setWidth(clamp(width + 10));
      }}
    />
  );
};

export default SidebarResizer;
