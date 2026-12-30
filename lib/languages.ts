// No server-only code here: safe to import from client components.

/** Languages a learner's words can be in, as short codes (ISO 639-1). */
export type LanguageCode = "en" | "uk" | "es";

/** The language the app teaches today. New words are saved with it. */
export const LEARNING_LANGUAGE: LanguageCode = "en";

/** Words saved before `language` existed are English. They are not rewritten. */
export const DEFAULT_LANGUAGE: LanguageCode = "en";
