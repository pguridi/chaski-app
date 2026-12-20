import { cloneElement } from "react";
import { Tooltip as HeroTooltip, TooltipProps } from "@heroui/react";
import { isMacOS } from "../helpers/platform";

interface Props extends Omit<TooltipProps, "content" | "children"> {
  content: string;
  children: React.ReactElement;
}

/** Tooltip that also names its control. macOS shows the system help tag, which a web view draws from `title`. */
const Tooltip: React.FC<Props> = ({ content, children, ...props }) => {
  const child = cloneElement(children, {
    "aria-label": children.props["aria-label"] ?? content,
    ...(isMacOS && { title: content }),
  });

  if (isMacOS) return child;
  return <HeroTooltip content={content} {...props}>{child}</HeroTooltip>;
};

export default Tooltip;
