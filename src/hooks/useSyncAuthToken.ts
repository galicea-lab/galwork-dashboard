/**
 * Jedno miejsce synchronizacji tokenu sesji z klientem API.
 *
 * `AuthProvider` (biblioteka nextjs-keycloak-auth) trzyma token w kontekście
 * React; `src/api/client.ts` dokleja go jako `Authorization: Bearer ...` do
 * każdego żądania. Ten hook przepisuje aktualny access_token do klienta API
 * natychmiast po zmianie (logowanie, odświeżenie, wylogowanie) i jest
 * używany przez wszystkie layouty - dzięki temu strona startowa (bez paska
 * bocznego) i podstrony zachowują się identycznie.
 */
import { useEffect, useRef } from 'react';
import { useAuth } from '@galicea-lab/nextjs-keycloak-auth';
import { setAuthToken, setRefreshHandler } from '@/api/client';

export function useSyncAuthToken(): string | null {
  const auth = useAuth();
  const accessToken = auth?.authToken?.access_token ?? null;
  const lastSyncedRef = useRef<string | null>(null);

  if (lastSyncedRef.current !== accessToken) {
    lastSyncedRef.current = accessToken;
    setAuthToken(accessToken);
  }

  // 2026-11-29: axios po 401 woła `refreshToken()` z kontekstu i ponawia
  // żądanie. Handler rejestrujemy w efekcie (razem z odświeżeniem tokenu
  // w kliencie API), a odświeżony token trafia też do `localStorage`.
  const refreshToken = auth?.refreshToken;
  useEffect(() => {
    if (!refreshToken) return;
    setRefreshHandler(async () => {
      const token = await refreshToken();
      const access = token?.access_token ?? null;
      setAuthToken(access);
      return access;
    });
    return () => setRefreshHandler(null);
  }, [refreshToken]);

  return accessToken;
}

export default useSyncAuthToken;
