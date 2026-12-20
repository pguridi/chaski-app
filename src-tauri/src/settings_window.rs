//! The Settings window of macOS: a window of fixed size with its panes in the toolbar.
//!
//! The page (src/settings.tsx) knows the panes, their names in the current language and their
//! height. It sends them here, and gets an event when a pane is chosen in the toolbar.

use std::cell::RefCell;

use objc2::{
    define_class, msg_send,
    rc::Retained,
    runtime::{NSObject, NSObjectProtocol, ProtocolObject},
    sel, DefinedClass, MainThreadMarker, MainThreadOnly,
};
use objc2_app_kit::{
    NSColor, NSImage, NSToolbar, NSToolbarDelegate, NSToolbarDisplayMode, NSToolbarItem,
    NSToolbarItemIdentifier, NSWindow, NSWindowCollectionBehavior, NSWindowTabbingMode,
    NSWindowToolbarStyle, NSWorkspace,
};
use objc2_foundation::{ns_string, NSArray, NSString};
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

const LABEL: &str = "settings";
const PANE_EVENT: &str = "settings://pane";
const WIDTH: f64 = 560.0;

#[derive(serde::Deserialize)]
pub struct Pane {
    id: String,
    title: String,
    /// Name of an SF Symbol.
    symbol: String,
}

struct Ivars {
    app: AppHandle,
    panes: Vec<Pane>,
}

define_class!(
    #[unsafe(super(NSObject))]
    #[thread_kind = MainThreadOnly]
    #[ivars = Ivars]
    struct PaneToolbar;

    impl PaneToolbar {
        #[unsafe(method(selectPane:))]
        fn select_pane(&self, item: &NSToolbarItem) {
            let id = item.itemIdentifier().to_string();
            let _ = self.ivars().app.emit_to(LABEL, PANE_EVENT, id);
        }
    }

    unsafe impl NSObjectProtocol for PaneToolbar {}

    unsafe impl NSToolbarDelegate for PaneToolbar {
        #[unsafe(method_id(toolbar:itemForItemIdentifier:willBeInsertedIntoToolbar:))]
        fn item(
            &self,
            _toolbar: &NSToolbar,
            id: &NSToolbarItemIdentifier,
            _inserted: bool,
        ) -> Option<Retained<NSToolbarItem>> {
            self.pane_item(id)
        }

        #[unsafe(method_id(toolbarDefaultItemIdentifiers:))]
        fn default_items(&self, _toolbar: &NSToolbar) -> Retained<NSArray<NSString>> {
            self.pane_ids()
        }

        #[unsafe(method_id(toolbarAllowedItemIdentifiers:))]
        fn allowed_items(&self, _toolbar: &NSToolbar) -> Retained<NSArray<NSString>> {
            self.pane_ids()
        }

        #[unsafe(method_id(toolbarSelectableItemIdentifiers:))]
        fn selectable_items(&self, _toolbar: &NSToolbar) -> Retained<NSArray<NSString>> {
            self.pane_ids()
        }
    }
);

impl PaneToolbar {
    fn new(app: AppHandle, panes: Vec<Pane>, mtm: MainThreadMarker) -> Retained<Self> {
        let this = Self::alloc(mtm).set_ivars(Ivars { app, panes });
        unsafe { msg_send![super(this), init] }
    }

    fn pane_item(&self, id: &NSToolbarItemIdentifier) -> Option<Retained<NSToolbarItem>> {
        let pane = self
            .ivars()
            .panes
            .iter()
            .find(|pane| pane.id == id.to_string())?;
        let symbol = NSString::from_str(&pane.symbol);
        let item = NSToolbarItem::initWithItemIdentifier(self.mtm().alloc(), id);
        item.setImage(
            NSImage::imageWithSystemSymbolName_accessibilityDescription(&symbol, None).as_deref(),
        );
        unsafe {
            item.setTarget(Some(self));
            item.setAction(Some(sel!(selectPane:)));
        }
        Some(item)
    }

    fn pane_ids(&self) -> Retained<NSArray<NSString>> {
        self.ivars()
            .panes
            .iter()
            .map(|pane| NSString::from_str(&pane.id))
            .collect()
    }
}

thread_local! {
    /// The toolbar only keeps weak references to its delegate.
    static DELEGATE: RefCell<Option<Retained<PaneToolbar>>> = const { RefCell::new(None) };
}

#[tauri::command]
pub fn open_settings_window(app: AppHandle) -> tauri::Result<()> {
    if let Some(window) = app.get_webview_window(LABEL) {
        // A window that is still loading shows itself when its page is ready.
        if window.is_visible()? {
            window.set_focus()?;
        }
        return Ok(());
    }

    let window = WebviewWindowBuilder::new(&app, LABEL, WebviewUrl::App("settings.html".into()))
        .inner_size(WIDTH, 300.0)
        .resizable(false)
        .minimizable(false)
        .maximizable(false)
        .transparent(true)
        .visible(false)
        .build()?;

    let window = ns_window(&window)?;
    // The page is transparent and lies on the window color of the system.
    window.setOpaque(true);
    window.setBackgroundColor(Some(&NSColor::windowBackgroundColor()));
    window.setTabbingMode(NSWindowTabbingMode::Disallowed);
    // Over the main window when that one is in full screen, instead of in another space.
    window.setCollectionBehavior(NSWindowCollectionBehavior::FullScreenAuxiliary);
    if !window.setFrameUsingName(ns_string!("Settings")) {
        window.center();
    }
    window.setFrameAutosaveName(ns_string!("Settings"));
    Ok(())
}

/// Shows a pane: its name in the title, its button selected and the window as high as the pane.
#[tauri::command]
pub fn show_settings_pane(
    window: WebviewWindow,
    panes: Vec<Pane>,
    selected: String,
    height: f64,
) -> tauri::Result<()> {
    let mtm = MainThreadMarker::new().expect("commands that are not async run on the main thread");
    let is_visible = window.is_visible()?;
    let ns_window = ns_window(&window)?;

    if let Some(pane) = panes.iter().find(|pane| pane.id == selected) {
        ns_window.setTitle(&NSString::from_str(&pane.title));
    }
    let titles: Vec<_> = panes
        .iter()
        .map(|pane| NSString::from_str(&pane.title))
        .collect();

    let toolbar = ns_window.toolbar().unwrap_or_else(|| {
        let delegate = PaneToolbar::new(window.app_handle().clone(), panes, mtm);
        let toolbar =
            NSToolbar::initWithIdentifier(NSToolbar::alloc(mtm), ns_string!("SettingsPanes"));
        toolbar.setDelegate(Some(ProtocolObject::from_ref(&*delegate)));
        toolbar.setAllowsUserCustomization(false);
        toolbar.setDisplayMode(NSToolbarDisplayMode::IconAndLabel);
        DELEGATE.replace(Some(delegate));
        ns_window.setToolbarStyle(NSWindowToolbarStyle::Preference);
        ns_window.setToolbar(Some(&toolbar));
        toolbar
    });
    for (item, title) in toolbar.items().iter().zip(&titles) {
        item.setLabel(title);
    }
    toolbar.setSelectedItemIdentifier(Some(&NSString::from_str(&selected)));

    fit_height(&ns_window, height, is_visible);
    if !is_visible {
        window.show()?;
        window.set_focus()?;
    }
    Ok(())
}

/// Gives the content this height. The top of the window stays in place, unless the bottom
/// would leave the screen.
fn fit_height(window: &NSWindow, height: f64, animate: bool) {
    let mut frame = window.frame();
    let top = frame.origin.y + frame.size.height;
    frame.size.height += height - window.contentLayoutRect().size.height;
    frame.origin.y = top - frame.size.height;
    if let Some(screen) = window.screen().map(|screen| screen.visibleFrame()) {
        frame.size.height = frame.size.height.min(screen.size.height);
        frame.origin.y = (top - frame.size.height).max(screen.origin.y);
    }
    let reduce_motion = NSWorkspace::sharedWorkspace().accessibilityDisplayShouldReduceMotion();
    window.setFrame_display_animate(frame, true, animate && !reduce_motion);
}

fn ns_window(window: &WebviewWindow) -> tauri::Result<Retained<NSWindow>> {
    let window = window.ns_window()?.cast::<NSWindow>();
    Ok(unsafe { Retained::retain(window) }.expect("the window is open"))
}
