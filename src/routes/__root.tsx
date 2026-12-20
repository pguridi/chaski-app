import { createRootRoute, Outlet } from "@tanstack/react-router";
import ApplicationLayout from "../components/layout/ApplicationLayout";
import { HeroUIProvider } from "@heroui/react";
import { EntriesProvider } from "../IndexEntriesContext";
import { SettingsProvider } from "../SettingsContext";

export const Route = createRootRoute({
  component: () => (
    <>
      <HeroUIProvider disableAnimation>
        <SettingsProvider>
          <EntriesProvider >
            <ApplicationLayout>
              <Outlet />
            </ApplicationLayout>
          </EntriesProvider >
        </SettingsProvider>
      </HeroUIProvider>
      {/* <TanStackRouterDevtools /> */}
    </>
  ),
});
