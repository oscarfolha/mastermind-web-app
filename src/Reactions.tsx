import { useEffect, useRef, useState } from 'react';
import { REACTIONS, REACTION_PAUSE_MS, type Reaction, type ReactionView, type RoomView } from '../shared/protocol.js';
import { play } from './effects.js';
import { useT } from './i18n.js';

const NAMES = Object.keys(REACTIONS) as Reaction[];
const SHOWN_MS = 3000;

/** O botão ao lado dos separadores. */
export function ReactionPicker({ onReact }: { onReact: (reaction: Reaction) => void }) {
  const t = useT();
  const [isOpen, setOpen] = useState(false);
  const [isPaused, setPaused] = useState(false);
  return (
    <div className="react" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button type="button" className="icon" aria-label={t.react} aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        <span aria-hidden="true">😀</span>
      </button>
      {isOpen && (
        <div className="react-menu" role="group" aria-label={t.react}>
          {NAMES.map((name) => (
            <button
              key={name} type="button" aria-label={t.reactions[name]} disabled={isPaused}
              onClick={() => {
                onReact(name);
                setOpen(false);
                // O servidor ignora as que vierem mais depressa.
                setPaused(true);
                setTimeout(() => setPaused(false), REACTION_PAUSE_MS);
              }}
            >
              <span aria-hidden="true">{REACTIONS[name]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** As reações que vão chegando, por cima do jogo e sem tapar os toques. */
export function ReactionBubbles({ room }: { room: RoomView }) {
  const t = useT();
  const [shown, setShown] = useState<ReactionView[]>([]);
  const last = useRef<number | null>(null);
  const { reactions, you } = room;
  useEffect(() => {
    const newest = reactions.at(-1)?.n ?? last.current ?? 0;
    // As que já lá estavam ao abrir a página não se repetem.
    const fresh = last.current === null ? [] : reactions.filter((r) => r.n > last.current!);
    last.current = newest;
    if (fresh.length === 0) return;
    setShown((old) => [...old, ...fresh]);
    setTimeout(() => setShown((old) => old.filter((r) => !fresh.includes(r))), SHOWN_MS);
    if (fresh.some((r) => r.playerId !== you)) play('place');
  }, [reactions, you]);
  return (
    <div className="bubbles" role="status">
      {shown.map((r) => (
        <p key={r.n}>
          <span role="img" aria-label={t.reactions[r.reaction]}>{REACTIONS[r.reaction]}</span>
          <small>{room.players.find((p) => p.id === r.playerId)?.name}</small>
        </p>
      ))}
    </div>
  );
}
