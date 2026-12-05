/**
 * The access token lives ONLY in memory (this module).
 * It is never written to localStorage/sessionStorage, so an XSS payload
 * cannot lift a long-lived credential. On reload the app silently obtains a
 * fresh access token using the HTTP-only refresh cookie.
 */
let accessToken: string | null = null;

export const tokenStore = {
  get: () => accessToken,
  set: (token: string | null) => {
    accessToken = token;
  },
  clear: () => {
    accessToken = null;
  },
};
