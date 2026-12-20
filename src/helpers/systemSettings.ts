/** The stored value of a setting that follows the system. */
export const AUTOMATIC = "system";

const LANGUAGES = ["en", "es"];

export const isLanguage = (language: string) => LANGUAGES.includes(language);

const browserLanguage = navigator.language.split("-")[0];

export const DEFAULT_SYSTEM_SETTINGS = {
  language: isLanguage(browserLanguage) ? browserLanguage : "en",
};
