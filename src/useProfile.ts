import { useEffect, useState } from 'react';
import { dayOf } from '../shared/daily.js';
import { newKey, parseKey, type ProfileView } from '../shared/profile.js';
import { RequestError, callApi } from './api.js';
import { load, save } from './storage.js';

export const savedKey = () => parseKey(load('key'));
export const setKey = (key: string | null) => save('key', key);

/** O código pessoal deste aparelho. Nasce na primeira vez que se joga. */
export function ensureKey(): string {
  const saved = savedKey();
  if (saved) return saved;
  const key = newKey();
  save('key', key);
  return key;
}

/** O dia em que o ecrã abriu. */
export const useToday = () => useState(() => dayOf(Date.now()))[0];

const EMPTY: ProfileView = { rivals: [], days: {} };

/**
 * O histórico guardado no servidor: undefined enquanto não chega, null se não há ligação.
 * Volta a pedi-lo quando `version` muda. `delay` dá tempo ao servidor para gravar a ronda que acabou.
 */
export function useProfile(version: unknown = 0, delay = 0): ProfileView | null | undefined {
  const [profile, setProfile] = useState<ProfileView | null | undefined>(() => (savedKey() ? undefined : EMPTY));
  useEffect(() => {
    const key = savedKey();
    if (!key) return;
    let isCurrent = true;
    const timer = setTimeout(() => {
      callApi({ type: 'profile', key }).then(
        (r) => isCurrent && setProfile(r.profile ?? EMPTY),
        (e: unknown) => {
          if (!(e instanceof RequestError)) throw e;
          if (isCurrent) setProfile((old) => old ?? null);
        },
      );
    }, delay);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [version, delay]);
  return profile;
}
