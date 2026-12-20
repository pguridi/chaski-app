import { Button } from "@heroui/react";
import { RiCheckLine } from '@remixicon/react';
import { useTranslation } from "react-i18next";
import { useSettings } from "../SettingsContext";
import { isMacOS } from "../helpers/platform";
import { AUTOMATIC } from "../helpers/systemSettings";
import { AutomaticButton, SettingsRow } from "./SettingsRow";
import SelectField from "./SelectField";

const COLORS = ['orange', 'green', 'red', 'blue', 'purple', 'yellow'];
const MODES = ['system', 'light', 'dark'] as const;

const ThemeSwitcher = () => {
  const { t } = useTranslation("configurations");
  const {
    currentTheme,
    themeColor,
    themeMode,
    handleSetThemeColor,
    handleSetThemeMode,
  } = useSettings();

  const resolvedMode = currentTheme.endsWith('-dark') ? 'dark' : 'light';

  return (
    <div className="flex flex-col gap-4">
      <SettingsRow label={t("look.themeMode")}>
        <SelectField
          label={t("look.themeMode")}
          variant="bordered"
          color="primary"
          className="max-w-xs"
          options={MODES.map((mode) => ({
            key: mode,
            label: isMacOS && mode === "system" ? t("look.automatic") : t(`look.mode.${mode}`),
          }))}
          value={themeMode}
          onValueChange={(mode) => handleSetThemeMode(mode as typeof MODES[number])}
        />
      </SettingsRow>

      <SettingsRow label={t("look.themeColor")}>
        <div className="flex flex-wrap items-center gap-2">
          {isMacOS && (
            <AutomaticButton
              isSelected={themeColor === AUTOMATIC}
              onPress={() => handleSetThemeColor(AUTOMATIC)}
            />
          )}
          {COLORS.map((color) => (
            <Button
              key={color}
              className={`${color}-${resolvedMode}`}
              color="primary"
              size="sm"
              radius="full"
              aria-label={color}
              aria-pressed={themeColor === color}
              variant={themeColor === color ? 'solid' : 'flat'}
              onPress={() => handleSetThemeColor(color)}
              isIconOnly
            >
              {themeColor === color && <RiCheckLine size={16} />}
            </Button>
          ))}
        </div>
      </SettingsRow>
    </div>
  );
};

export default ThemeSwitcher;
