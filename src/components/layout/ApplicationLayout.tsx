import React, { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useTranslation } from 'react-i18next';
import { useRouter } from "@tanstack/react-router";
import { listen } from "@tauri-apps/api/event";
import SideBar from "../SideBar";
import { AppContext } from "../../AppContext";
import { useSettings } from "../../SettingsContext";
import { AccountInterface } from "../../interfaces";
import { load } from '@tauri-apps/plugin-store';
import FeedbackModal from "../FeedbackModal";
import SidebarResizer from "../SidebarResizer";
import WindowTitlebar from "../WindowTitlebar";
import NativeMenus from "../NativeMenus";
import WindowResizeHandles from "../WindowResizeHandles";
import { indexAccounts } from "../../helpers/accountsData";
import { useDisclosure } from "@heroui/react";
import { NotificationProvider } from "../../NotificationContext";
import { Alert, Button } from "@heroui/react";
import checkForUpdates from "../../helpers/updater";
import { KeyboardProvider } from "../../keyboard/KeyboardProvider";
import { useSwipeNavigation } from "../../hooks/useSwipeNavigation";
import { isMacOS, isMobilePlatform } from "../../helpers/platform";
import { quitOnCloseRequest } from "../../helpers/closeBehavior";
import { useEntries } from "../../IndexEntriesContext";

interface ApplicationProps {
  children: React.ReactNode;
}

const OPML_IMPORT_PROGRESS_EVENT = "opml://import-progress";
const NOTIFICATION_OPEN_ROUTE_EVENT = "notification://open-route";

interface OpmlImportProgressPayload {
  status?: "started" | "progress" | "finished" | "error";
  message?: string;
  detected?: number;
  processed?: number;
  added?: number;
  errors?: number;
  currentUrl?: string | null;
}

const UpdaterBootstrap: React.FC = () => {
  useEffect(() => {
    if (isMobilePlatform) return;
    checkForUpdates();

    // The app can stay open in the tray for days: check again when the user comes back to it.
    const unlisten = getCurrentWindow().onFocusChanged(({ payload: focused }) => {
      if (focused) checkForUpdates();
    });
    return () => {
      unlisten.then((f) => f());
    };
  }, []);

  return null;
};

const ApplicationLayout: React.FC<ApplicationProps> = ({ children }) => {
  const { t } = useTranslation(['alerts', 'common']);
  useSwipeNavigation();
  const router = useRouter();
  const { dropCache } = useEntries();
  const [sideBarOpen, setSideBarOpen] = useState(true);
  const [isNarrowWindow, setIsNarrowWindow] = useState(false);
  const [isSidebarHoverVisible, setIsSidebarHoverVisible] = useState(false);
  const [entriesLayout, setEntriesLayout] = useState<string>("list");
  const [entriesOrder, setEntriesOrder] = useState<"desc" | "asc">("desc");
  const [showReadEntries, setShowReadEntries] = useState<boolean>(true);
  const [showHiddenEntries, setShowHiddenEntries] = useState<boolean>(false);
  const settings = useSettings();
  const { contentWidth } = settings;
  const [isMobile, setIsMobile] = useState(false);
  const [accounts, setAccounts] = useState<
    AccountInterface[]>([]);
  const [currentAccount, setCurrentAccount] = useState<AccountInterface | null>(null);
  const [persistedCurrentAccountId, setPersistedCurrentAccountId] = useState<number | null>(null);
  const [persistedAccountIdLoaded, setPersistedAccountIdLoaded] = useState<boolean>(false);
  const [showFeedbackAlert, setShowFeedbackAlert] = useState<boolean>(false);
  const [showOpmlImportAlert, setShowOpmlImportAlert] = useState<boolean>(false);
  const [isOpmlImportRunning, setIsOpmlImportRunning] = useState<boolean>(false);
  const [opmlImportProgress, setOpmlImportProgress] = useState<{
    message: string;
    detected: number;
    processed: number;
    added: number;
    errors: number;
  }>({
    message: "",
    detected: 0,
    processed: 0,
    added: 0,
    errors: 0,
  });
  const feedbackModalState = useDisclosure();
  const isTauriApp = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

  // Desktop window that is neither maximized nor fullscreen: draw a margin + shadow
  // so the frameless transparent window stays visible over similar backgrounds.
  const [isWindowExpanded, setIsWindowExpanded] = useState(false);
  const isFloatingWindow = isTauriApp && !isMobilePlatform && !isMacOS && !isWindowExpanded;

  useEffect(() => {
    if (!isTauriApp || isMobilePlatform) return;
    const appWindow = getCurrentWindow();
    let unlisten: (() => void) | undefined;
    let cancelled = false;

    const sync = async () => {
      try {
        const [maximized, fullscreen] = await Promise.all([
          appWindow.isMaximized(),
          appWindow.isFullscreen(),
        ]);
        if (!cancelled) setIsWindowExpanded(maximized || fullscreen);
      } catch (error) {
        console.error("Failed to read window state:", error);
      }
    };

    sync();
    appWindow.onResized(sync).then((fn) => {
      if (cancelled) fn(); else unlisten = fn;
    });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [isTauriApp]);

  const isMobileViewPort = () => {
    return window.innerWidth < 768
  };

  const updateIsMobileStatus = () => {
    setIsMobile(isMobilePlatform && isMobileViewPort());
  }

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--content-width',
      isMobile ? "100%" : contentWidth.toString() + "px"
    );
  }, [contentWidth, isMobile]);

  const handleSetEntriesLayout = async (layout: string) => {
    const store = await load('settings.json', { autoSave: true });
    await store.set('entries-layout', { value: layout });
    setEntriesLayout(layout);
  };

  const handleSetEntriesOrder = async (order: "desc" | "asc") => {
    const store = await load('settings.json', { autoSave: true });
    await store.set('entries-order', { value: order });
    setEntriesOrder(order);
  };

  const getPersistedEntriesOrder = async () => {
    const store = await load('settings.json', { autoSave: true });
    const stored = await store.get<{ value: "desc" | "asc" }>('entries-order');
    setEntriesOrder(stored?.value === 'asc' ? 'asc' : 'desc');
  };

  const handleSetShowReadEntries = async (show: boolean) => {
    const store = await load('settings.json', { autoSave: true });
    await store.set('show-read-entries', { value: show });
    setShowReadEntries(show);
  };

  const handleSetShowHiddenEntries = async (show: boolean) => {
    const store = await load('settings.json', { autoSave: true });
    await store.set('show-hidden-entries', { value: show });
    setShowHiddenEntries(show);
  };

  const getPersistedEntriesLayout = async () => {
    const store = await load('settings.json', { autoSave: true });
    const stored = await store.get<{ value: string }>('entries-layout');
    setEntriesLayout(stored?.value ?? 'list');
  };

  const getPersistedShowReadEntries = async () => {
    const store = await load('settings.json', { autoSave: true });
    const stored = await store.get<{ value: boolean }>('show-read-entries');
    setShowReadEntries(stored?.value ?? true);
  };

  const getPersistedShowHiddenEntries = async () => {
    const store = await load('settings.json', { autoSave: true });
    const stored = await store.get<{ value: boolean }>('show-hidden-entries');
    setShowHiddenEntries(stored?.value ?? false);
  };

  useEffect(() => {
    getCurrentAccounts();
    getPersistedCurrentAccountId();
    getPersistedEntriesLayout();
    getPersistedEntriesOrder();
    getPersistedShowReadEntries();
    getPersistedShowHiddenEntries();
    updateIsMobileStatus()
    setSideBarOpen(!isMobileViewPort());

    const feedbackTimer = setTimeout(() => {
      setShowFeedbackAlert(true);
    }, 30 * 60 * 1000); // 30 minutes

    window.addEventListener("resize", updateIsMobileStatus);
    return () => {
      window.removeEventListener("resize", updateIsMobileStatus);
      clearTimeout(feedbackTimer);
    };
  }, []);

  useEffect(() => {
    if (sideBarOpen) {
      setIsSidebarHoverVisible(false);
    }
  }, [sideBarOpen]);

  useEffect(() => {
    if (!isMacOS) return;
    const unlisten = quitOnCloseRequest();
    return () => {
      unlisten.then((f) => f());
    };
  }, []);

  // Selections and toolbar items are dimmed while the window is in the background.
  useEffect(() => {
    if (!isMacOS) return;
    const setFocused = (focused: boolean) =>
      document.documentElement.toggleAttribute("data-window-inactive", !focused);
    getCurrentWindow().isFocused().then(setFocused);
    const unlisten = getCurrentWindow().onFocusChanged(({ payload }) => setFocused(payload));
    return () => {
      unlisten.then((f) => f());
    };
  }, []);

  // Like a native split view, hide the sidebar when the window gets too narrow for it
  // and bring it back when there is room again. Opened in a narrow window, it floats.
  useEffect(() => {
    if (!isMacOS) return;
    const query = window.matchMedia("(min-width: 768px)");
    let reopen = !query.matches;
    setIsNarrowWindow(!query.matches);
    const onChange = () => {
      setIsNarrowWindow(!query.matches);
      setSideBarOpen((open) => {
        if (query.matches) return open || reopen;
        reopen = open;
        return false;
      });
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!isTauriApp) return;
    const unlisten = listen<string>(NOTIFICATION_OPEN_ROUTE_EVENT, async (event) => {
      await router.navigate({ to: event.payload });
      // The cached list of the feed would not include its new entries.
      if (event.payload.startsWith("/feeds/")) dropCache();
    });
    return () => {
      unlisten.then((f) => f());
    };
  }, [isTauriApp, router]);

  useEffect(() => {
    if (!isTauriApp) {
      return;
    }

    let unlisten: (() => void) | undefined;

    const setupListener = async () => {
      unlisten = await listen<OpmlImportProgressPayload>(OPML_IMPORT_PROGRESS_EVENT, (event) => {
        const payload = event.payload ?? {};
        const status = payload.status;

        setOpmlImportProgress((prev) => ({
          message: payload.message ?? prev.message,
          detected: payload.detected ?? prev.detected,
          processed: payload.processed ?? prev.processed,
          added: payload.added ?? prev.added,
          errors: payload.errors ?? prev.errors,
        }));

        if (status === "started" || status === "progress") {
          setIsOpmlImportRunning(true);
          setShowOpmlImportAlert(true);
          return;
        }

        if (status === "finished" || status === "error") {
          setIsOpmlImportRunning(false);
          setShowOpmlImportAlert(true);
        }
      });
    };

    setupListener();

    return () => {
      if (unlisten) {
        unlisten();
      }
    };
  }, [isTauriApp]);

  const getCurrentAccounts = async () => {
    try {
      const accountResponse = await indexAccounts()
      setAccounts(accountResponse);
    } catch (error) {
      console.error("Error fetching feeds:", error);
    }
  };

  const getPersistedCurrentAccountId = async () => {
    const store = await load('settings.json', { autoSave: true });
    const persistedAccount = await store.get<{ value: number | null }>('current-account-id');

    if (typeof persistedAccount?.value === "number") {
      setPersistedCurrentAccountId(persistedAccount.value);
    } else {
      setPersistedCurrentAccountId(null);
    }
    setPersistedAccountIdLoaded(true);
  };

  useEffect(() => {
    if (!persistedAccountIdLoaded) {
      return;
    }

    if (accounts.length === 0) {
      setCurrentAccount(null);
      return;
    }

    const currentAccountStillExists = !!currentAccount &&
      accounts.some((account) => account.id === currentAccount.id);

    if (currentAccountStillExists) {
      return;
    }

    const persistedAccount = accounts.find((account) => account.id === persistedCurrentAccountId);

    if (persistedAccount) {
      setCurrentAccount(persistedAccount);
      return;
    }

    setCurrentAccount(accounts[0]);
  }, [accounts, currentAccount, persistedCurrentAccountId, persistedAccountIdLoaded]);

  useEffect(() => {
    if (!persistedAccountIdLoaded) {
      return;
    }

    const persistCurrentAccount = async () => {
      const store = await load('settings.json', { autoSave: true });
      await store.set('current-account-id', { value: currentAccount?.id ?? null });
    };

    persistCurrentAccount();
  }, [currentAccount, persistedAccountIdLoaded]);

  return (
    <AppContext.Provider
      value={{
        ...settings,
        sideBarOpen,
        setSideBarOpen,
        entriesLayout,
        handleSetEntriesLayout,
        entriesOrder,
        handleSetEntriesOrder,
        showReadEntries,
        handleSetShowReadEntries,
        showHiddenEntries,
        handleSetShowHiddenEntries,
        isMobile,
        isMobilePlatform,
        setAccounts,
        accounts,
        currentAccount,
        setCurrentAccount
      }}
    >
      <NotificationProvider>
        <KeyboardProvider>
          <UpdaterBootstrap />
          {isMacOS && <NativeMenus />}
            <div className={`relative h-dvh ${isFloatingWindow ? "p-3" : ""}`}>
                {isTauriApp && !isMacOS && <WindowResizeHandles />}
                <div className={`relative h-full ${isMacOS ? "" : "bg-background"} overflow-hidden flex flex-col ${isFloatingWindow ? "rounded-xl shadow-[0_2px_10px_rgba(0,0,0,0.35)]" : isTauriApp && !isMobilePlatform ? "" : "rounded-2xl"}`} >
                {isTauriApp && <WindowTitlebar />}

                <div className="app-panes relative min-h-0 flex-1 flex gap-2">
                  {/* Name what moves: with `transition-all`, WebKit can leave the links in the color of the previous theme. */}
                  {!sideBarOpen && !isMobile && (
                    <>
                      <div
                        className="absolute left-0 top-0 bottom-0 z-40 w-3"
                        aria-hidden="true"
                        onMouseEnter={() => setIsSidebarHoverVisible(true)}
                      />

                      <div
                        data-sidebar="floating"
                        className={`absolute left-0 top-0 bottom-0 z-50 h-full w-72 max-w-[85vw] shadow-xl transition-[translate,opacity] duration-200 ease-out ${isSidebarHoverVisible
                          ? "translate-x-0 opacity-100 pointer-events-auto"
                          : "-translate-x-full opacity-0 pointer-events-none"
                          }`}
                        onMouseEnter={() => setIsSidebarHoverVisible(true)}
                        onMouseLeave={() => setIsSidebarHoverVisible(false)}
                      >
                        <SideBar />
                      </div>
                    </>
                  )}

                  {sideBarOpen && !isMobile && (
                    <div
                      data-sidebar={isNarrowWindow ? "floating" : "docked"}
                      className="relative h-full w-full md:w-3/5 lg:w-2/5 xl:w-1/5 transition-[width] duration-200 ease-out"
                    >
                      <SideBar />
                      {isMacOS && <SidebarResizer />}
                    </div>
                  )}

                  {sideBarOpen && isMobile && (
                    <>
                      {/* Dark backdrop — tap to close */}
                      <div
                        className="absolute inset-0 z-40 bg-black/50 transition-opacity duration-200"
                        onClick={() => setSideBarOpen(false)}
                      />
                      {/* Sidebar panel — 80% wide, slides in from left */}
                      <div className="absolute left-0 top-0 bottom-0 z-50 h-full w-[80%] shadow-2xl transition-transform duration-200 ease-out">
                        <SideBar />
                      </div>
                    </>
                  )}

                  <div className="app-content contents">{children}</div>
                  {showOpmlImportAlert && (
                    <div className="fixed bottom-4 left-4 z-50 max-w-lg">
                      <Alert
                        color={isOpmlImportRunning ? "primary" : (opmlImportProgress.errors > 0 ? "warning" : "success")}
                        description={`${isOpmlImportRunning ? t('alerts:opml.running') : t('alerts:opml.finished')}\n${t('alerts:opml.stats', { detected: opmlImportProgress.detected, processed: opmlImportProgress.processed, added: opmlImportProgress.added, errors: opmlImportProgress.errors })}`}
                        endContent={
                          !isOpmlImportRunning ? (
                            <Button
                              color="default"
                              size="sm"
                              variant="flat"
                              onPress={() => setShowOpmlImportAlert(false)}
                            >
                              {t('common:close')}
                            </Button>
                          ) : null
                        }
                        title={isOpmlImportRunning ? t('alerts:opml.importingTitle') : t('alerts:opml.completedTitle')}
                        variant="faded"
                      />
                    </div>
                  )}
                  {showFeedbackAlert && (
                    <div className="fixed bottom-4 right-4 z-50">
                      <Alert
                        color="warning"
                        description={t('alerts:feedback.body')}
                        endContent={
                          <div className="flex gap-2">
                            <Button
                              color="warning"
                              size="sm"
                              variant="flat"
                              onPress={() => {
                                feedbackModalState.onOpen();
                                setShowFeedbackAlert(false);
                              }}
                            >
                              {t('alerts:feedback.give')}
                            </Button>
                            <Button
                              color="default"
                              size="sm"
                              variant="flat"
                              onPress={() => setShowFeedbackAlert(false)}
                            >
                              {t('common:close')}
                            </Button>
                          </div>
                        }
                        title={t('alerts:feedback.title')}
                        variant="faded"
                      />
                    </div>
                  )}
                  <FeedbackModal
                    isOpen={feedbackModalState.isOpen}
                    onOpenChange={feedbackModalState.onOpenChange}
                  />
                </div>
              </div>
            </div>
        </KeyboardProvider>
      </NotificationProvider>
    </AppContext.Provider>
  );
};

export default ApplicationLayout;
