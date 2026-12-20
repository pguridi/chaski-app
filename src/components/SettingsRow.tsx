import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Button, SwitchProps } from "@heroui/react";
import Switch from "./Switch";

interface SettingsRowProps {
  label: string;
  children: React.ReactNode;
}

/** One setting. The label is for the form layout of macOS (macos.css); elsewhere this is a plain wrapper. */
export const SettingsRow: React.FC<SettingsRowProps> = ({ label, children }) => (
  <div data-settings-row>
    <span data-settings-label className="hidden">{label}</span>
    {children}
  </div>
);

/** Makes a setting follow the system. */
export function AutomaticButton({ isSelected, onPress }: { isSelected: boolean; onPress: () => void }) {
  const { t } = useTranslation("configurations");

  return (
    <Button
      size="sm"
      color={isSelected ? "primary" : "default"}
      variant={isSelected ? "solid" : "flat"}
      aria-pressed={isSelected}
      onPress={onPress}
    >
      {t("look.automatic")}
    </Button>
  );
}

interface SwitchRowProps extends Omit<SwitchProps, "children"> {
  label: string;
  description?: string;
}

/** A label on the left, with its switch on the right. */
export const SwitchRow: React.FC<SwitchRowProps> = ({ label, description, ...props }) => {
  const id = useId();

  return (
    <div data-settings-row className="flex items-center justify-between gap-4">
      <div>
        <p id={id} className={`font-medium ${props.isDisabled ? "text-foreground-400" : ""}`}>{label}</p>
        {description && <p className="text-xs text-foreground-400">{description}</p>}
      </div>
      <Switch aria-labelledby={id} color="primary" {...props} />
    </div>
  );
};
