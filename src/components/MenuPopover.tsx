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
  if (isMacOS) {
    return cloneElement(trigger, {
      "aria-haspopup": "menu",
      title: tooltip ?? trigger.props.title,
      onPress: (event) => popupMenuBelow(event.target, menuItems()),
    });
  }

  const button = <PopoverTrigger>{trigger}</PopoverTrigger>;

  return (
    <Popover placement="bottom-end" isOpen={isOpen} onOpenChange={onOpenChange}>
      {tooltip ? (
        <Tooltip content={tooltip} delay={300}>
          <div>{button}</div>
        </Tooltip>
      ) : (
        button
      )}
      <PopoverContent className={contentClassName}>{children}</PopoverContent>
    </Popover>
  );
}
