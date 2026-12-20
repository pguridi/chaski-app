import { createLazyFileRoute } from "@tanstack/react-router";
import MainSectionLayout from "../components/layout/MainSectionLayout";
import { useAppContext } from "../AppContext";
import { useTranslation } from "react-i18next";
import ThemeSwitcher from "../components/ThemeSwitcher";
import KeybindingsSettings from "../components/KeybindingsSettings";
import {
  AutostartSettings,
  CloseToTraySetting,
  DiscoverSetting,
  LanguageSetting,
  MarkAsReadSetting,
  TextPreview,
  TextSettings,
  UnreadCountSetting,
} from "../components/SettingsFields";
import { useKeybindings } from "../keyboard/KeybindingsProvider";
import ContentWidthControl from "../components/ContentWidthControl";

export const Route = createLazyFileRoute("/configurations")({
  component: Configurations,
});

function SectionTitle({ title }: { title: string }) {
  return (
    <div className="pb-6">
      <h2 data-settings-title className="text-2xl font-bold">{title}</h2>
      <div className="mt-2 h-px bg-divider" />
    </div>
  );
}

export default function Configurations() {
  const { t } = useTranslation("configurations");

  const { isMobile, isMobilePlatform } = useAppContext();
  const { supported: keyboardSupported } = useKeybindings();

  return (
    <MainSectionLayout>
      <div className="flex flex-col max-w-(--content-width) mx-auto px-4">
        {/* Page header */}
        <div data-settings-header className="py-8">
          <h1 className="text-3xl pt-2 font-bold">{t("tabs.lookAndFeel")}</h1>
          <p className="pt-1 pb-4 text-foreground-500">
            {t("look.title")} · {t("behavior.title")} · {t("language.title")}
          </p>
        </div>

        {/* ── Look & Feel ── */}
        <section className="pb-10">
          <SectionTitle title={t("tabs.lookAndFeel")} />

          <div data-settings-group className="flex flex-col gap-8">
            {/* Theme */}
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground-500 pb-3">
                {t("look.theme")}
              </h3>
              <ThemeSwitcher />
            </div>

            {/* Font family */}
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground-500 pb-3">
                {t("look.text")}
              </h3>
              <div className="flex flex-col gap-4 max-w-xs">
                <TextSettings />
              </div>
            </div>

            {/* Content width. On mobile the content always uses the full screen width. */}
            {!isMobile && <ContentWidthControl className="max-w-xs" />}

            {/* Preview */}
            <TextPreview />
          </div>
        </section>

        {/* ── Behavior ── */}
        <section className="pb-10">
          <SectionTitle title={t("tabs.behavior")} />

          <div data-settings-group className="flex flex-col gap-5">
            <MarkAsReadSetting />

            <div className="h-px bg-divider" />

            <UnreadCountSetting />

            <div className="h-px bg-divider" />

            <DiscoverSetting />

            {!isMobilePlatform && (
              <>
                <div className="h-px bg-divider" />

                <AutostartSettings />

                <div className="h-px bg-divider" />

                <CloseToTraySetting />
              </>)}
          </div>
        </section>

        {/* ── Keyboard ── */}
        {keyboardSupported && !isMobilePlatform && (
          <section className="pb-10">
            <SectionTitle title={t("keyboard.title")} />
            <KeybindingsSettings />
          </section>
        )}

        {/* ── Language ── */}
        <section className="pb-16">
          <SectionTitle title={t("tabs.language")} />

          <div data-settings-group className="max-w-xs">
            <LanguageSetting />
          </div>
        </section>
      </div>
    </MainSectionLayout>
  );
}
