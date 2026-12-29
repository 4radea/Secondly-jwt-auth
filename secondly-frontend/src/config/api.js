// URL base backend dibaca dari environment variable Vite (VITE_API_BASE_URL).
// Fallback ke localhost:3000 hanya digunakan saat pengembangan lokal.
export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
).replace(/\/+$/, '');
