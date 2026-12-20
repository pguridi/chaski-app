//! The macOS settings that Chaski uses until the user picks something else.

use std::ptr::NonNull;

use block2::RcBlock;
use objc2_app_kit::{NSFont, NSFontTextStyleBody, NSSystemColorsDidChangeNotification};
use objc2_foundation::{
    ns_string, NSBundle, NSDictionary, NSNotification, NSNotificationCenter, NSUserDefaults,
};
use tauri::{AppHandle, Emitter};

#[derive(Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemSettings {
    theme_color: &'static str,
    text_size: f64,
    language: Option<String>,
}

#[tauri::command]
pub fn system_settings() -> SystemSettings {
    let body = unsafe {
        NSFont::preferredFontForTextStyle_options(NSFontTextStyleBody, &NSDictionary::new())
    };
    SystemSettings {
        theme_color: theme_color(),
        text_size: body.pointSize(),
        // The first language of the user that Info.plist lists.
        language: NSBundle::mainBundle()
            .preferredLocalizations()
            .firstObject()
            .map(|language| language.to_string()),
    }
}

/// The theme color next to the accent color. WebKit always reports blue as `AccentColor`.
fn theme_color() -> &'static str {
    let defaults = NSUserDefaults::standardUserDefaults();
    let key = ns_string!("AppleAccentColor");
    // Multicolor has no value: every app uses a color of its own.
    if defaults.objectForKey(key).is_none() {
        return "orange";
    }
    match defaults.integerForKey(key) {
        0 | 6 => "red", // 6 is pink
        2 => "yellow",
        3 => "green",
        4 => "blue",
        5 => "purple",
        _ => "orange", // 1, and -1 for graphite
    }
}

/// Tells the windows when the accent color changes.
pub fn watch(app: &AppHandle) {
    let app = app.clone();
    let on_change = RcBlock::new(move |_: NonNull<NSNotification>| {
        let _ = app.emit("system-settings://changed", system_settings());
    });
    unsafe {
        NSNotificationCenter::defaultCenter().addObserverForName_object_queue_usingBlock(
            Some(NSSystemColorsDidChangeNotification),
            None,
            None,
            &on_change,
        );
    }
}
