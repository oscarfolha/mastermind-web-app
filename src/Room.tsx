import { useState } from 'react';
import { MAX_GUESSES, emptyDraft, isValidCode, type Draft, type Mode } from '../shared/game.js';
import type { ErrorCode, RoomView } from '../shared/protocol.js';
import { Composer } from './Composer.js';
import { useT } from './i18n.js';
import { Clue, PegRow } from './Peg.js';
import { useRoom, type Session } from './useRoom.js';

function Ranking({ room }: { room: RoomView }) {
  const t = useT();
  const sorted = room.players.toSorted((a, b) => b.wins - a.wins);
  return (
    <section className="ranking" aria-label={t.ranking}>
      <h2>{t.ranking}</h2>
      <ol>
        {sorted.map((p) => (
          <li key={p.id} data-away={!p.online || undefined}>
            {/* Empatados partilham o lugar. */}
            <span className="place">{sorted.findIndex((q) => q.wins === p.wins) + 1}</span>
            <span className="who">
              {p.name}
              {p.id === room.you && <small> ({t.you})</small>}
              {!p.online && <small> ({t.away})</small>}
            </span>
            <span className="wins">{t.wins(p.wins)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function SoloScore({ room }: { room: RoomView }) {
  const t = useT();
  const played = room.round - (room.phase === 'adivinhar' ? 1 : 0);
  return <p className="solo-score">{t.soloScore(room.players[0]?.wins ?? 0, played)}</p>;
}

function Board({ room, draft }: { room: RoomView; draft: Draft }) {
  const t = useT();
  const current = room.phase === 'adivinhar' ? room.guesses.length : -1;
  return (
    <ol className="board" aria-label={t.attempt(Math.min(room.guesses.length + 1, MAX_GUESSES), MAX_GUESSES)}>
      {Array.from({ length: MAX_GUESSES }, (_, i) => {
        const guess = room.guesses[i];
        return (
          <li key={i} data-current={i === current || undefined} data-played={guess ? true : undefined}>
            <Clue kind="colors" value={guess?.colors ?? null} />
            <PegRow slots={guess?.code ?? (i === current ? draft : emptyDraft())} />
            <Clue kind="positions" value={guess?.positions ?? null} />
          </li>
        );
      })}
    </ol>
  );
}

function ModePicker({ room, onChange }: { room: RoomView; onChange: (mode: Mode) => void }) {
  const t = useT();
  const isHost = room.you === room.hostId;
  return (
    <fieldset className="modes" disabled={!isHost}>
      <legend>{t.repeats}</legend>
      {(['pares', 'unicas'] as const).map((mode) => (
        <label key={mode}>
          <input type="radio" name="mode" checked={room.mode === mode} onChange={() => onChange(mode)} />
          <span>{t.modes[mode]}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function Room({ session, onGone }: { session: Session; onGone: (error: ErrorCode | null) => void }) {
  const t = useT();
  const { room, draft, offline, error, send, setDraft } = useRoom(session, onGone);
  /** A chave que estou a montar só sai do browser quando a escondo. */
  const [secret, setSecret] = useState<Draft>(emptyDraft);
  const [copied, setCopied] = useState(false);

  if (!room || !draft) return <p className="loading" role="status">{offline ? t.offline : t.loading}</p>;

  const canStart = room.solo || room.players.length >= 2;
  const isSetter = room.setterId === room.you;
  const nameOf = (id: string | null) => room.players.find((p) => p.id === id)?.name ?? '';
  const guessers = room.players.filter((p) => p.id !== room.setterId);

  const share = async () => {
    const url = `${location.origin}/?sala=${room.code}`;
    const text = t.shareText(room.code);
    try {
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Partilha cancelada: o código continua visível.
    }
  };

  const hideSecret = async () => {
    if (!isValidCode(secret, room.mode)) return;
    await send({ type: 'secret', code: secret });
    setSecret(emptyDraft());
  };

  const play = () => {
    if (isValidCode(draft, room.mode)) void send({ type: 'confirm', code: draft });
  };

  const won = (room.result === 'resistiu') === isSetter;
  const headline = { true: { true: t.resisted, false: t.crackedByOthers }, false: { true: t.cracked, false: t.notCracked } } as const;

  const panel = () => {
    switch (room.phase) {
      case 'espera':
        return (
          <>
            <p className="lead">{room.solo ? t.soloIntro : room.players.length < 2 ? t.waitingPlayers : t.waitingStart(nameOf(room.nextSetterId))}</p>
            <ModePicker room={room} onChange={(mode) => void send({ type: 'mode', mode })} />
            <button className="primary" disabled={!canStart} onClick={() => void send({ type: 'start' })}>
              {t.start}
            </button>
          </>
        );
      case 'escolher':
        return isSetter ? (
          <>
            <p className="lead">{t.chooseSecret}</p>
            <Composer draft={secret} mode={room.mode} onChange={setSecret} />
            <button className="primary" disabled={!isValidCode(secret, room.mode)} onClick={() => void hideSecret()}>
              {t.setSecret}
            </button>
          </>
        ) : (
          <p className="lead waiting" role="status">{t.otherChooses(nameOf(room.setterId))}</p>
        );
      case 'adivinhar':
        return (
          <>
            <p className="lead" role="status">{t.attempt(room.guesses.length + 1, MAX_GUESSES)}</p>
            {isSetter ? (
              <div className="secret">
                <span>{t.yourSecret}</span>
                <PegRow slots={room.secret ?? emptyDraft()} label={t.yourSecret} />
              </div>
            ) : (
              <>
                <Composer draft={draft} mode={room.mode} onChange={setDraft} />
                <button
                  className="primary"
                  disabled={!isValidCode(draft, room.mode) || room.confirms.includes(room.you)}
                  onClick={play}
                >
                  {guessers.length > 1 ? t.agree(room.confirms.length, guessers.length) : t.submit}
                </button>
              </>
            )}
          </>
        );
      case 'fim':
        return (
          <>
            <p className="headline" role="status" data-won={won || undefined}>{headline[`${isSetter}`][`${won}`]}</p>
            <div className="secret">
              <span>{t.secretWas}</span>
              <PegRow slots={room.secret ?? emptyDraft()} label={t.secretWas} />
            </div>
            <ModePicker room={room} onChange={(mode) => void send({ type: 'mode', mode })} />
            <button className="primary" disabled={!canStart} onClick={() => void send({ type: 'start' })}>
              {room.solo ? t.again : room.nextSetterId === room.you ? t.nextYou : t.next(nameOf(room.nextSetterId))}
            </button>
          </>
        );
    }
  };

  return (
    <main className="room" data-phase={room.phase}>
      <div className="room-bar">
        {room.solo ? (
          <strong>{t.solo}</strong>
        ) : (
          <button className="code" onClick={() => void share()} aria-label={`${t.share}: ${room.code}`}>
            <span data-testid="room-code">{room.code}</span>
            <small>{copied ? t.copied : t.share}</small>
          </button>
        )}
        <button className="quiet" onClick={() => window.confirm(room.solo ? t.soloLeaveConfirm : t.leaveConfirm) && void send({ type: 'leave' })}>
          {room.solo ? t.soloLeave : t.leave}
        </button>
      </div>
      {room.solo ? <SoloScore room={room} /> : <Ranking room={room} />}
      {room.phase !== 'espera' && <Board room={room} draft={draft} />}
      <section className="panel">{panel()}</section>
      {(offline || error) && <p className="toast" role="alert">{offline ? t.offline : t.errors[error!]}</p>}
    </main>
  );
}
