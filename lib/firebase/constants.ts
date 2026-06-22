/**
 * Constants safe to import from any runtime (Edge middleware included). Keep
 * this file free of `server-only` and the Admin SDK so the middleware bundle
 * stays Edge-compatible.
 */

/** Name of the Firebase session cookie. */
export const SESSION_COOKIE = "__session";
