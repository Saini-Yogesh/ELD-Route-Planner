/**
 * Centralized frontend environment configuration.
 * Avoids calling import.meta.env directly across components.
 */

export const env = {
  // If in production, default to relative paths or fall back to VITE_API_URL
  API_URL: import.meta.env.VITE_API_URL || ''
};

export default env;
