import { useEffect, useRef, useState } from 'react';
import { dayNumber, resultText } from '../shared/daily.js';
import { MAX_GUESSES, emptyDraft, isValidCode, type Draft } from '../shared/game.js';
import { formatNotes, parseNotes, type Notes } from '../shared/notes.js';
import { TURN_SECONDS, type ErrorCode, type Options, type RoomView } from '../shared/protocol.js';
import { Composer } from './Composer.js';
import { Confetti } from './Confetti.js';
import { play } from './effects.js';
import { useT } from './i18n.js';
import { Clue, PegRow } from './Peg.js';
import { Ranking, Standings, duelScore } from './Standings.js';
import { load, save } from './storage.js';
import { useRoom, type Session } from './useRoom.js';

const nameIn = (room: RoomView, id: string | null | undefined) => room.players.find((p) => p.id === id)?.name ?? '';

function SoloScore({ room }: { room: RoomView }) {
  const t = useT();
  const played = room.round - (room.phase === 'adivinhar' ? 1 : 0);
  return <p className="solo-score">{t.soloScore(room.players[0]?.wins ?? 0, played)}</p>;
}

/** Numa corrida: em que tentativa vai cada adversário, e as últimas pistas que teve. */
function Rivals({ room }: { room: RoomView }) {
  const t = useT();
  return (
    <ul className="rivals">
      {room.rivals.map(({ id, clues }) => {
        const last = clues.at(-1);
        return (
          <li key={id}>
            <span>{nameIn(room, id)}</span>
            <span>{clues.length}/{MAX_GUESSES}</span>
            {last && <Clue kind="colors" value={last.colors} missed={last.missed} />}
            {last && !last.missed && <Clue kind="positions" value={last.positions} />}
            {!last && <small>{t.noGuesses}</small>}
          </li>
        );
      })}
    </ul>
  );
}

function Board({ room, draft, hasNotes }: { room: RoomView; draft: Draft; hasNotes: boolean }) {
  const t = useT();
  const current = room.phase === 'adivinhar' ? room.guesses.length : -1;
  const list = useRef<HTMLOListElement>(null);
  // Com as notas abertas o tabuleiro encolhe e desliza: a linha atual tem de ficar à vista.
  useEffect(() => {
    const row = list.current?.children[current] as HTMLElement | undefined;
    if (row) list.current!.scrollTop = row.offsetTop + row.offsetHeight * 1.5 - list.current!.clientHeight;
  }, [current, hasNotes]);
  return (
    <ol ref={list} className="board" aria-label={t.attempt(Math.min(room.guesses.length + 1, MAX_GUESSES), MAX_GUESSES)}>
      {Array.from({ length: MAX_GUESSES }, (_, i) => {
        const guess = room.guesses[i];
        return (
          <li key={i} data-current={i === current || undefined} data-played={guess ? true : undefined} data-missed={guess?.missed}>
            <Clue kind="colors" value={guess?.colors ?? null} missed={guess?.missed} />
            <PegRow slots={guess?.code ?? (i === current ? draft : emptyDraft())} />
            <Clue kind="positions" value={guess?.positions ?? null} missed={guess?.missed} />
          </li>
        );
      })}
    </ol>
  );
}

function Choice<T extends string | number>({ name, legend, value, options, disabled, onChange }: {
  name: string; legend: string; value: T; options: readonly (readonly [T, string])[]; disabled: boolean; onChange: (value: T) => void;
}) {
  return (
    <fieldset className="modes" disabled={disabled}>
      <legend>{legend}</legend>
      {options.map(([option, label]) => (
        <label key={option}>
          <input type="radio" name={name} checked={value === option} onChange={() => onChange(option)} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}

function OptionsPicker({ room, onChange }: { room: RoomView; onChange: (options: Partial<Options>) => void }) {
  const t = useT();
  const disabled = room.you !== room.hostId;
  return (
    <div className="options">
      {room.game !== 'solo' && (
        <Choice
          name="game" legend={t.game} disabled={disabled} value={room.game === 'corrida' ? 'corrida' : 'chave'}
          options={[['chave', t.games.chave], ['corrida', t.games.corrida]]}
          onChange={(game) => onChange({ game })}
        />
      )}
      <Choice
        name="mode" legend={t.repeats} disabled={disabled} value={room.mode}
        options={[['pares', t.modes.pares], ['unicas', t.modes.unicas]]}
        onChange={(mode) => onChange({ mode })}
      />
      <Choice
        name="turn" legend={t.turnTime} disabled={disabled} value={room.turnSeconds}
        options={TURN_SECONDS.map((s) => [s, s === 0 ? t.noLimit : s < 60 ? `${s} s` : `${s / 60} min`] as const)}
        onChange={(turnSeconds) => onChange({ turnSeconds })}
      />
    </div>
  );
}

/** Mostra o tempo e, quando acaba, vai saber o que o servidor decidiu. */
function Countdown({ endsAt, onEnd }: { endsAt: number; onEnd: () => void }) {
  const t = useT();
  const [now, setNow] = useState(Date.now);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 250);
    // A folga cobre a que o servidor dá às jogadas do último segundo.
    const done = setTimeout(() => end.current(), Math.max(0, endsAt - Date.now()) + 1300);
    return () => {
      clearInterval(tick);
      clearTimeout(done);
    };
  }, [endsAt]);
  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000));
  return (
    <span className="countdown" role="timer" aria-label={t.timeLeft} data-urgent={seconds <= 10 || undefined}>
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
    </span>
  );
}

/** As notas deste jogo, guardadas só neste aparelho. */
function useNotes(room: RoomView | null) {
  const game = room ? `${room.code}-${room.round}` : '';
  const [isOpen, setOpen] = useState(() => load('notes-open') === '1');
  const [stored, setStored] = useState<{ game: string; notes: Notes } | null>(null);
  if (room && stored?.game !== game) setStored({ game, notes: parseNotes(load(`notes:${room.code}`), game) });
  return {
    isOpen,
    notes: stored?.notes,
    setNotes: (notes: Notes) => {
      if (room) save(`notes:${room.code}`, formatNotes(notes, game));
      setStored({ game, notes });
    },
    toggle: () => {
      save('notes-open', isOpen ? null : '1');
      setOpen(!isOpen);
    },
  };
}

/** Toca quando algo muda, nunca ao abrir a página. */
function useGameSounds(room: RoomView | null) {
  const previous = useRef<RoomView | null>(null);
  useEffect(() => {
    const before = previous.current;
    previous.current = room;
    if (!room || !before || before.rev === room.rev) return;
    const isSetter = room.setterId === room.you;
    if (room.phase === 'fim' && before.phase !== 'fim') play(room.winners.includes(room.you) ? 'win' : 'lose');
    else if (room.phase !== before.phase && (room.phase === 'escolher' ? isSetter : room.phase === 'adivinhar' && !isSetter)) play('turn');
    else if (room.guesses.length > before.guesses.length) play('clue');
  }, [room]);
}

async function shareOrCopy(data: { text: string; url: string }): Promise<'shared' | 'copied' | 'cancelled'> {
  try {
    if (navigator.share) {
      await navigator.share(data);
      return 'shared';
    }
    await navigator.clipboard.writeText(`${data.text}\n${data.url}`);
    return 'copied';
  } catch {
    return 'cancelled';
  }
}

export function Room({ session, onGone }: { session: Session; onGone: (error: ErrorCode | null) => void }) {
  const t = useT();
  const { room, endsAt, sync, draft, offline, error, send, setDraft } = useRoom(session, onGone);
  /** A chave que estou a montar só sai do browser quando a escondo. */
  const [secret, setSecret] = useState<Draft>(emptyDraft);
  const [copied, setCopied] = useState(false);
  const [showStandings, setShowStandings] = useState(false);
  const [lastPhase, setLastPhase] = useState(room?.phase);
  const notebook = useNotes(room);
  useGameSounds(room);
  // Quando o jogo avança, volta a ele: pode ser a tua vez.
  if (room && room.phase !== lastPhase) {
    setLastPhase(room.phase);
    setShowStandings(false);
  }

  if (!room || !draft) return <p className="loading" role="status">{offline ? t.offline : t.loading}</p>;

  const isDaily = room.game === 'diario';
  const isAlone = room.game === 'solo' || isDaily;
  const canStart = isAlone || room.players.length >= 2;
  const isSetter = room.setterId === room.you;
  const guessers = room.players.filter((p) => p.id !== room.setterId);
  const isTeam = room.game === 'chave' && guessers.length > 1;
  const won = room.winners.includes(room.you);
  const canNote = room.phase === 'adivinhar' && !isSetter && room.guesses.length < MAX_GUESSES;
  const hasNotes = canNote && notebook.isOpen;
  const hasTabs = !isAlone && room.phase !== 'espera';
  const isStandings = hasTabs && showStandings;
  const duel = duelScore(room);
  const dailyTitle = room.day ? `${t.daily} #${dayNumber(room.day)}` : '';
  const needsReset = secret.some(Boolean) && !(room.phase === 'escolher' && isSetter);
  if (needsReset) setSecret(emptyDraft());

  const share = async (text: string, url: string) => {
    if ((await shareOrCopy({ text, url })) !== 'copied') return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  const start = () => void send({ type: 'start' });
  const setOptions = (options: Partial<Options>) => void send({ type: 'options', options });

  const exit = () => {
    // O desafio fica guardado: podes voltar a ele até ao fim do dia.
    if (isDaily) onGone(null);
    else if (window.confirm(isAlone ? t.soloLeaveConfirm : t.leaveConfirm)) void send({ type: 'leave' });
  };

  const headline = () => {
    if (room.game === 'corrida') {
      if (won) return t.wonRace;
      return room.winners.length > 0 ? t.lostRace(nameIn(room, room.winners[0])) : t.nobodyCracked;
    }
    if (isSetter) return won ? t.resisted : t.crackedByOthers;
    return won ? t.cracked : t.notCracked;
  };

  /** O que o jogo que acabou mudou na ronda. */
  const roundText = () => {
    const round = room.rounds.at(-1);
    if (isAlone || room.game === 'corrida' || !round) return null;
    if (!round.winners) return t.roundContinues(round.number);
    if (round.winners.length === 0) return t.roundTied(round.number);
    return t.roundWon(round.number, round.winners.map((id) => round.scores.find((s) => s.id === id)!.name).join(', '));
  };

  const startLabel = () => {
    if (isAlone) return t.again;
    if (room.game === 'corrida') return t.raceAgain;
    return room.nextSetterId === room.you ? t.nextYou : t.next(nameIn(room, room.nextSetterId));
  };

  const lobbyText = () => {
    if (isAlone) return t.soloIntro;
    if (!canStart) return t.waitingPlayers;
    return room.game === 'corrida' ? t.raceIntro : t.waitingStart(nameIn(room, room.nextSetterId));
  };

  const panel = () => {
    switch (room.phase) {
      case 'espera':
        return (
          <>
            <p className="lead">{lobbyText()}</p>
            <OptionsPicker room={room} onChange={setOptions} />
            <button className="primary" disabled={!canStart} onClick={start}>{t.start}</button>
          </>
        );
      case 'escolher':
        return isSetter ? (
          <>
            <p className="lead">{t.chooseSecret}</p>
            <Composer draft={secret} mode={room.mode} onChange={setSecret} />
            <button
              className="primary" disabled={!isValidCode(secret, room.mode)}
              onClick={() => isValidCode(secret, room.mode) && void send({ type: 'secret', code: secret })}
            >
              {t.setSecret}
            </button>
          </>
        ) : (
          <p className="lead waiting" role="status">{t.otherChooses(nameIn(room, room.setterId))}</p>
        );
      case 'adivinhar':
        if (room.guesses.length >= MAX_GUESSES) return <p className="lead waiting" role="status">{t.outOfTries}</p>;
        return (
          <>
            <div className="lead attempt">
              <span role="status">{t.attempt(room.guesses.length + 1, MAX_GUESSES)}</span>
              {endsAt !== null && <Countdown endsAt={endsAt} onEnd={() => void sync()} />}
              {canNote && <button type="button" className="notes-toggle" aria-pressed={hasNotes} onClick={notebook.toggle}>{t.notes}</button>}
            </div>
            {isSetter ? (
              <div className="secret">
                <span>{t.yourSecret}</span>
                <PegRow slots={room.secret ?? emptyDraft()} label={t.yourSecret} />
              </div>
            ) : (
              <>
                <Composer
                  draft={draft} mode={room.mode} onChange={setDraft}
                  notes={hasNotes ? notebook.notes : undefined} onNotes={notebook.setNotes}
                />
                <button
                  className="primary"
                  disabled={!isValidCode(draft, room.mode) || room.confirms.includes(room.you)}
                  onClick={() => isValidCode(draft, room.mode) && void send({ type: 'confirm', code: draft })}
                >
                  {isTeam ? t.agree(room.confirms.length, guessers.length) : t.submit}
                </button>
              </>
            )}
          </>
        );
      case 'fim':
        return (
          <>
            <p className="headline" role="status" data-won={won || undefined}>{headline()}</p>
            {roundText() && <p className="round-text">{roundText()}</p>}
            <div className="secret">
              <span>{t.secretWas}</span>
              <PegRow slots={room.secret ?? emptyDraft()} label={t.secretWas} />
            </div>
            {isDaily ? (
              <>
                <button className="primary" onClick={() => void share(resultText(`Mastermind · ${dailyTitle}`, room.guesses), location.origin)}>
                  {copied ? t.resultCopied : t.shareResult}
                </button>
                <p className="hint">{t.dailyTomorrow}</p>
              </>
            ) : (
              <>
                <details className="change-rules">
                  <summary>{t.changeRules}</summary>
                  <OptionsPicker room={room} onChange={setOptions} />
                </details>
                <button className="primary" disabled={!canStart} onClick={start}>{startLabel()}</button>
              </>
            )}
          </>
        );
    }
  };

  return (
    <main className="room" data-phase={room.phase} data-notes={(hasNotes && !isStandings) || undefined}>
      {room.phase === 'fim' && won && <Confetti />}
      <div className="room-bar">
        {isAlone ? (
          <strong>{isDaily ? dailyTitle : t.solo}</strong>
        ) : (
          <button
            className="code" aria-label={`${t.share}: ${room.code}`}
            onClick={() => void share(t.shareText(room.code), `${location.origin}/?sala=${room.code}`)}
          >
            <span data-testid="room-code">{room.code}</span>
            <small>{copied ? t.copied : t.share}</small>
          </button>
        )}
        <button className="quiet" onClick={exit}>{isDaily ? t.back : isAlone ? t.soloLeave : t.leave}</button>
      </div>
      <div className="standing">
        {isDaily ? <p className="solo-score">{t.dailyIntro}</p> : isAlone ? <SoloScore room={room} /> : null}
        {!hasTabs && !isAlone && (room.rounds.length > 0 ? <Standings room={room} /> : <Ranking room={room} />)}
        {hasTabs && (
          <div className="tabs" role="tablist">
            <button type="button" role="tab" aria-selected={!isStandings} onClick={() => setShowStandings(false)}>{t.gameTab}</button>
            <button type="button" role="tab" aria-selected={isStandings} onClick={() => setShowStandings(true)}>
              {t.ranking}{' '}
              {duel && <b>{duel.you.wins}-{duel.other.wins}</b>}
            </button>
          </div>
        )}
        {room.game === 'corrida' && hasTabs && !isStandings && <Rivals room={room} />}
      </div>
      {isStandings ? <Standings room={room} /> : (
        <>
          {room.phase !== 'espera' && <Board room={room} draft={draft} hasNotes={hasNotes} />}
          <section className="panel">{panel()}</section>
        </>
      )}
      {(offline || error) && <p className="toast" role="alert">{offline ? t.offline : t.errors[error!]}</p>}
    </main>
  );
}
