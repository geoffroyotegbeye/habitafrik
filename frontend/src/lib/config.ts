// Runtime configuration — chargée une seule fois au démarrage

let _apiBaseURL: string | null = null;

const DEFAULT_URL = 'http://127.0.0.1:8000';

export async function loadRuntimeConfig(): Promise<void> {
  // En dev Vite, la variable d'env est disponible immédiatement — pas besoin de fetch
  if (import.meta.env.VITE_API_BASE_URL) {
    _apiBaseURL = import.meta.env.VITE_API_BASE_URL;
    return;
  }

  // En production (Lambda / déploiement), on tente de charger depuis /api/config
  try {
    const res = await fetch('/api/config', { signal: AbortSignal.timeout(3000) });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (data?.API_BASE_URL) {
          _apiBaseURL = data.API_BASE_URL;
          return;
        }
      }
    }
  } catch {
    // Silencieux — on tombe sur le fallback
  }

  _apiBaseURL = DEFAULT_URL;
}

export function getAPIBaseURL(): string {
  return _apiBaseURL ?? DEFAULT_URL;
}

export const config = {
  get API_BASE_URL() {
    return getAPIBaseURL();
  },
};
