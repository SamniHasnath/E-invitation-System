/**
 * True when this build answers API calls from built-in sample data instead of a backend.
 * Set VITE_MOCK_API=true to turn it on. Builds on Vercel turn it on by default
 * (see vite.config.ts) until VITE_MOCK_API=false is set there.
 */
export const MOCK_API_ENABLED = import.meta.env.VITE_MOCK_API === 'true';
