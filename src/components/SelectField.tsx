import { Select, SelectItem, SelectProps } from "@heroui/react";
import { isMacOS } from "../helpers/platform";

interface SelectOption {
  key: string;
  label: string;
  className?: string;
}

interface SelectFieldProps
  extends Omit<SelectProps, "children" | "onChange" | "selectedKeys" | "defaultSelectedKeys" | "label" | "placeholder"> {
  label?: string;
  /** Shown when nothing is chosen; giving one also lets the user clear the choice. */
  placeholder?: string;
  options: SelectOption[];
  value: string;
  onValueChange: (value: string) => void;
}

/** A choice from a short list. WebKit draws a plain select as a pop-up button that opens a native menu. */
export default function SelectField({ options, value, onValueChange, ...props }: SelectFieldProps) {
  const { label, placeholder, className } = props;

  if (isMacOS) {
    return (
      <div className={`flex flex-col items-start gap-1 text-sm ${className ?? ""}`}>
        {label && <span className="text-foreground-500" aria-hidden="true">{label}</span>}
        <select
          aria-label={label ?? props["aria-label"]}
          // Tailwind clears the background and border, and WebKit then drops the native look.
          style={{ all: "revert", font: "menu", margin: 0, maxWidth: "100%" }}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
        >
          {(placeholder || !options.some((option) => option.key === value)) && (
            <option value="">{placeholder}</option>
          )}
          {options.map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <Select
      {...props}
      selectedKeys={value ? [value] : []}
      disallowEmptySelection={!placeholder}
      onChange={(event) => onValueChange(event.target.value)}
    >
      {options.map((option) => (
        <SelectItem key={option.key} className={option.className}>
          {option.label}
        </SelectItem>
      ))}
    </Select>
  );
}
