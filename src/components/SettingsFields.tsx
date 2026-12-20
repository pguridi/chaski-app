import { Button, Slider } from "@heroui/react";
import { RiAddLine, RiSubtractLine } from "@remixicon/react";
import { enable, isEnabled, disable } from "@tauri-apps/plugin-autostart";
import { invoke } from "@tauri-apps/api/core";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { useSettings } from "../SettingsContext";
import { AutomaticButton, SettingsRow, SwitchRow } from "./SettingsRow";
import SelectField from "./SelectField";
import { fonts } from "../helpers/fonts";
import { isMacOS } from "../helpers/platform";
import { AUTOMATIC } from "../helpers/systemSettings";
import { getCloseToTray, setCloseToTray } from "../helpers/closeBehavior";
import { getStartMinimized, setStartMinimized } from "../helpers/startMinimized";
import { getDiscoverConsent, setDiscoverConsent } from "../helpers/discoverConsent";
import { onSettingsChanged } from "../helpers/settingsSync";
import { setShowUnreadCount, useShowUnreadCount } from "../helpers/unreadIndicator";

/*
 * The rows of the settings, shared by the settings page and the macOS Settings window,
 * which groups them in another way.
 */

const MIN_FONT_SIZE = 12;
const MAX_FONT_SIZE = 28;

/** Font, text size and letter spacing. */
export function TextSettings() {
  const { t } = useTranslation("configurations");
  const {
    handleSetCurrentFont,
    currentFont,
    fontSize,
    currentFontSize,
    handleSetCurrentFontSize,
    currentFontSpace,
    handleSetCurrentFontSpace,
  } = useSettings();

  return (
    <>
      <SettingsRow label={t("look.font")}>
        <SelectField
          aria-label={t("look.font")}
          variant="bordered"
          color="primary"
          classNames={{ value: currentFont }}
          options={fonts.map((font) => ({ ...font, className: font.key }))}
          value={currentFont}
          onValueChange={handleSetCurrentFont}
        />
      </SettingsRow>

      {/* Font size */}
      <SettingsRow label={t("look.fontSize")}>
        <div className="flex items-center justify-between gap-2">
          {isMacOS && (
            <AutomaticButton
              isSelected={fontSize === AUTOMATIC}
              onPress={() => handleSetCurrentFontSize(AUTOMATIC)}
            />
          )}
          <Button
            isIconOnly
            size="sm"
            variant="flat"
            aria-label="Decrease font size"
            isDisabled={currentFontSize <= MIN_FONT_SIZE}
            onPress={() =>
              handleSetCurrentFontSize(
                Math.max(MIN_FONT_SIZE, currentFontSize - 1),
              )
            }
          >
            <RiSubtractLine size={16} />
          </Button>
          <span className="text-sm font-medium tabular-nums">
            {currentFontSize}px
          </span>
          <Button
            isIconOnly
            size="sm"
            variant="flat"
            aria-label="Increase font size"
            isDisabled={currentFontSize >= MAX_FONT_SIZE}
            onPress={() =>
              handleSetCurrentFontSize(
                Math.min(MAX_FONT_SIZE, currentFontSize + 1),
              )
            }
          >
            <RiAddLine size={16} />
          </Button>
        </div>
      </SettingsRow>

      {/* Letter spacing */}
      <SettingsRow label={t("look.fontSpace")}>
        <Slider
          label={t("look.fontSpace")}
          size="sm"
          color="primary"
          step={0.01}
          maxValue={0.1}
          minValue={-0.1}
          fillOffset={0}
          defaultValue={0}
          formatOptions={{ signDisplay: "exceptZero" }}
          value={currentFontSpace}
          onChangeEnd={(value: number | number[]) =>
            handleSetCurrentFontSpace(
              Array.isArray(value) ? value[0] : value,
            )
          }
        />
      </SettingsRow>
    </>
  );
}

export function TextPreview() {
  const { t } = useTranslation("configurations");

  return (
    <div data-settings-preview className="border rounded-2xl p-4 max-w-prose">
      <p className="text-xs font-semibold uppercase tracking-wide text-foreground-400 pb-2">
        {t("look.example")}
      </p>
      <p className="article-text text-sm leading-relaxed">{t("look.exampleText")}</p>
    </div>
  );
}

export function MarkAsReadSetting() {
  const { t } = useTranslation("configurations");
  const { currentMarkAsReadOnHover, handleSetMarkAsReadOnHover } = useSettings();

  return (
    <SwitchRow
      label={t("behavior.markAsRead")}
      isSelected={currentMarkAsReadOnHover}
      onValueChange={handleSetMarkAsReadOnHover}
    />
  );
}

export function UnreadCountSetting() {
  const { t } = useTranslation("configurations");
  const showUnreadCount = useShowUnreadCount();

  return (
    <SwitchRow
      label={t("behavior.unreadIndicator")}
      isSelected={showUnreadCount}
      onValueChange={setShowUnreadCount}
    />
  );
}

export function DiscoverSetting() {
  const { t } = useTranslation("configurations");
  const [discoverEnabled, setDiscoverEnabled] = useState(false);

  useEffect(() => {
    getDiscoverConsent().then((c) => setDiscoverEnabled(c === "granted")).catch(() => {});
    return onSettingsChanged(({ discoverConsent }) => {
      if (discoverConsent !== undefined) setDiscoverEnabled(discoverConsent);
    });
  }, []);

  return (
    <SwitchRow
      label={t("behavior.discover")}
      description={t("behavior.discoverDesc")}
      isSelected={discoverEnabled}
      onValueChange={(v) => { setDiscoverEnabled(v); setDiscoverConsent(v); }}
    />
  );
}

/** Not for mobile platforms. */
export function AutostartSettings() {
  const { t } = useTranslation("configurations");
  const [autostartState, setAutostartState] = useState(false);
  const [startMinimized, setStartMinimizedState] = useState(false);
  const [isFlatpak, setIsFlatpak] = useState(false);

  useEffect(() => {
    const loadAutostartState = async () => {
      const flatpak = await invoke<boolean>("is_flatpak");
      setIsFlatpak(flatpak);
      if (!flatpak) {
        isEnabled().then((state) => setAutostartState(state));
        getStartMinimized().then(setStartMinimizedState);
      }
    };
    loadAutostartState();
  }, []);

  async function handleAutostartChange() {
    if (isFlatpak) return;
    if (autostartState) {
      disable();
      setAutostartState(false);
    } else {
      enable();
      setAutostartState(true);
    }
  }

  return (
    <>
      <SwitchRow
        label={isFlatpak ? t('behavior.autostartFlatpak') : t('behavior.autostart')}
        isSelected={autostartState}
        onValueChange={handleAutostartChange}
        isDisabled={isFlatpak}
      />

      {!isFlatpak && (
        <SwitchRow
          label={t('behavior.startMinimized')}
          isSelected={startMinimized}
          onValueChange={(v) => { setStartMinimized(v); setStartMinimizedState(v); }}
          isDisabled={!autostartState}
        />
      )}
    </>
  );
}

/** Not for mobile platforms. */
export function CloseToTraySetting() {
  const { t } = useTranslation("configurations");
  const [closeToTray, setCloseToTrayState] = useState(getCloseToTray());

  return (
    <SwitchRow
      label={t('behavior.closeToTray')}
      isSelected={closeToTray}
      onValueChange={(v) => { setCloseToTray(v); setCloseToTrayState(v); }}
    />
  );
}

export function LanguageSetting() {
  const { t } = useTranslation("configurations");
  const { currentLanguage, handleSetCurrentLanguage } = useSettings();

  return (
    <SettingsRow label={t("language.title")}>
      <SelectField
        label={t("language.select")}
        variant="bordered"
        color="primary"
        options={[
          { key: AUTOMATIC, label: t("look.automatic") },
          { key: "en", label: "English" },
          { key: "es", label: "Español" },
        ]}
        value={currentLanguage}
        onValueChange={handleSetCurrentLanguage}
      />
    </SettingsRow>
  );
}
