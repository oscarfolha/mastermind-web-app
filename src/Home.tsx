import { useState, type FormEvent } from 'react';
import { dailyStreak } from '../shared/profile.js';
import type { ApiRequest, ErrorCode } from '../shared/protocol.js';
import { RequestError, callApi } from './api.js';
import { useT } from './i18n.js';
import { Install } from './Install.js';
import { PegRow } from './Peg.js';
import { load, save } from './storage.js';
import { ensureKey, useProfile, useToday } from './useProfile.js';
import type { Session } from './useRoom.js';

interface Props {
  /** Código vindo do link partilhado. */
  initialCode: string;
  initialError: ErrorCode | null;
  onEnter: (session: Session) => void;
  savedDaily: () => Session | null;
  onDaily: (session: Session) => void;
}

export function Home({ initialCode, initialError, onEnter, savedDaily, onDaily }: Props) {
  const t = useT();
  const [name, setName] = useState(() => load('name') ?? '');
  const [code, setCode] = useState(initialCode);
  const profile = useProfile();
  const streak = dailyStreak(profile?.days ?? {}, useToday()).current;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorCode | 'offline' | null>(initialError);

  const enter = async (request: ApiRequest) => {
    setBusy(true);
    setError(null);
    try {
      const { room, token } = await callApi(request);
      const session = { code: room!.code, token: token! };
      if (request.type === 'create' || request.type === 'join') save('name', name.trim());
      if (request.type === 'daily') onDaily(session);
      onEnter(session);
    } catch (e) {
      setBusy(false);
      setError(e instanceof RequestError ? e.code : 'unknown');
    }
  };
  /** Um desafio por dia: se já o começaste, voltas a ele. */
  const daily = () => {
    const session = savedDaily();
    if (session) onEnter(session);
    else void enter({ type: 'daily', key: ensureKey() });
  };
  const join = (e: FormEvent) => {
    e.preventDefault();
    void enter({ type: 'join', code, name, key: ensureKey() });
  };
  const createButton = (
    <button type="button" className={initialCode ? 'quiet' : 'primary'} disabled={busy} onClick={() => void enter({ type: 'create', name, key: ensureKey() })}>
      {t.create}
    </button>
  );

  return (
    <main className="home">
      <div className="hero" aria-hidden="true">
        <PegRow slots={['vermelho', 'amarelo', 'azul', null]} />
      </div>
      <h1>Mastermind</h1>
      <p className="tagline">{t.tagline}</p>
      <form onSubmit={join}>
        <label>
          {t.name}
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} autoComplete="nickname" />
        </label>
        {!initialCode && createButton}
        {!initialCode && (
          <div className="pair">
            <button type="button" className="secondary" disabled={busy} onClick={() => void enter({ type: 'solo' })}>
              {t.solo}
            </button>
            <button type="button" className="secondary" disabled={busy} onClick={daily}>{t.daily}</button>
          </div>
        )}
        {!initialCode && <p className="or">{t.haveCode}</p>}
        <label>
          {t.roomCode}
          <input
            className="code-input"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="off"
            placeholder="000000"
          />
        </label>
        <button type="submit" className={initialCode ? 'primary' : 'secondary'} disabled={busy || code.length !== 6}>
          {t.join}
        </button>
        {initialCode && createButton}
        {error && <p className="form-error" role="alert">{error === 'offline' ? t.offline : t.errors[error]}</p>}
      </form>
      <div className="home-more">
        <a href="#perfil">{t.history}{streak > 0 && <span> 🔥 {t.days(streak)}</span>}</a>
        <Install />
      </div>
    </main>
  );
}
