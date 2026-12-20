import { cloneElement, ReactElement, ReactNode } from "react";
import { ButtonProps, Popover, PopoverContent, PopoverTrigger, Tooltip } from "@heroui/react";
import { isMacOS } from "../helpers/platform";
import { NativeMenuItem, popupMenuBelow } from "../helpers/nativeMenu";

interface MenuPopoverProps {
  trigger: ReactElement<ButtonProps>;
  tooltip?: string;
  /** What the native menu shows; read each time it opens. */
  menuItems: () => NativeMenuItem[];
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  contentClassName?: string;
  children: ReactNode;
}

/** A popover that is really a menu: macOS opens a native menu at the button instead. */
export default function MenuPopover({
  trigger,
  tooltip,
  menuItems,
  isOpen,
  onOpenChange,
  contentClassName,
  children,
}: MenuPopoverProps) {
  const withTooltip = (button: ReactElement) =>
    tooltip ? (
      <Tooltip content={tooltip} delay={300}>
        <div>{button}</div>
      </Tooltip>
    ) : (
      button
    );

  if (isMacOS) {
    return cloneElement(trigger, {
      "aria-haspopup": "menu",
      title: tooltip ?? trigger.props.title,
      onPress: (event) => popupMenuBelow(event.target, menuItems()),
    });
  }

  return (
    <Popover placement="bottom-end" isOpen={isOpen} onOpenChange={onOpenChange}>
      {withTooltip(<PopoverTrigger>{trigger}</PopoverTrigger>)}
      <PopoverContent className={contentClassName}>{children}</PopoverContent>
    </Popover>
  );
}
