import { Select, SelectItem, SelectProps } from "@heroui/react";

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

/** A choice from a short list. */
export default function SelectField({ options, value, onValueChange, ...props }: SelectFieldProps) {
  return (
    <Select
      {...props}
      selectedKeys={value ? [value] : []}
      disallowEmptySelection={!props.placeholder}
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
