import { cloneElement } from "react";
import { Tooltip as HeroTooltip, TooltipProps } from "@heroui/react";

interface Props extends Omit<TooltipProps, "content" | "children"> {
  content: string;
  children: React.ReactElement;
}

/** Tooltip that also names its control. */
const Tooltip: React.FC<Props> = ({ content, children, ...props }) => {
  const child = cloneElement(children, {
    "aria-label": children.props["aria-label"] ?? content,
  });

  return <HeroTooltip content={content} {...props}>{child}</HeroTooltip>;
};

export default Tooltip;
