import { useCallback, useEffect, useRef, useState } from 'react';
import type { Draft } from '../shared/game.js';
import type { Action, ErrorCode, RoomView } from '../shared/protocol.js';
import { RequestError, callApi } from './api.js';

const POLL_MS = 1500;
/** Sem novidades durante algum tempo, pergunta menos vezes para poupar o plano gratuito. */
const IDLE_AFTER_MS = 3 * 60_000;
const IDLE_POLL_MS = 5000;
/** A solo ninguém mais mexe no jogo: basta confirmar de vez em quando que há ligação. */
const SOLO_POLL_MS = 30_000;

export interface Session {
  code: string;
  token: string;
}

export function useRoom(session: Session, onGone: (error: ErrorCode | null) => void) {
  const [room, setRoom] = useState<RoomView | null>(null);
  /** Quando acaba o tempo desta jogada, no relógio deste aparelho. */
  const [endsAt, setEndsAt] = useState<number | null>(null);
  /** Quando o tabuleiro me apareceu, no relógio deste aparelho. */
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);
  /** A minha alteração à jogada, mostrada antes de o servidor responder. */
  const [pendingDraft, setPendingDraft] = useState<Draft | null>(null);

  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const pending = useRef(0);
  const lastRev = useRef(0);
  const lastChange = useRef(0);
  const alone = useRef(false);
  const goneRef = useRef(onGone);
  useEffect(() => {
    goneRef.current = onGone;
  });

  const run = useCallback(
    async (action: Action): Promise<void> => {
      try {
        const { room: next } = await callApi({ ...action, room: session.code, token: session.token });
        setOffline(false);
        if (!next) return goneRef.current(null);
        // Uma resposta atrasada não pode desfazer uma mais recente.
        if (next.rev < lastRev.current) return;
        if (next.rev > lastRev.current) lastChange.current = Date.now();
        lastRev.current = next.rev;
        alone.current = next.game === 'solo' || next.game === 'diario';
        setRoom(next);
        setEndsAt(next.timeLeft === null ? null : Date.now() + next.timeLeft);
        setStartedAt(next.elapsed === null ? null : Date.now() - next.elapsed);
      } catch (e) {
        if (!(e instanceof RequestError)) throw e;
        if (e.gone) goneRef.current(e.code as ErrorCode);
        else if (e.code === 'offline') setOffline(true);
        else if (action.type !== 'sync') setError(e.code);
      }
    },
    [session],
  );

  /** As ações seguem por ordem: a confirmação nunca ultrapassa a cor que acabaste de largar. */
  const send = useCallback(
    (action: Action) => {
      setError(null);
      lastChange.current = Date.now();
      pending.current++;
      const done = queue.current.then(() => run(action)).finally(() => {
        if (--pending.current === 0) setPendingDraft(null);
      });
      queue.current = done;
      return done;
    },
    [run],
  );

  const setDraft = useCallback(
    (draft: Draft) => {
      setPendingDraft(draft);
      void send({ type: 'draft', draft });
    },
    [send],
  );

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let polling = false;
    lastChange.current = Date.now();

    const poll = async () => {
      if (stopped || polling || document.hidden) return;
      clearTimeout(timer);
      polling = true;
      if (pending.current === 0) await run({ type: 'sync' });
      polling = false;
      if (stopped) return;
      const idle = Date.now() - lastChange.current > IDLE_AFTER_MS;
      timer = setTimeout(poll, alone.current ? SOLO_POLL_MS : idle ? IDLE_POLL_MS : POLL_MS);
    };
    void poll();
    document.addEventListener('visibilitychange', poll);
    window.addEventListener('online', poll);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', poll);
      window.removeEventListener('online', poll);
    };
  }, [run]);

  const sync = useCallback(() => run({ type: 'sync' }), [run]);

  return { room, endsAt, startedAt, sync, draft: pendingDraft ?? room?.draft ?? null, offline, error, send, setDraft };
}
