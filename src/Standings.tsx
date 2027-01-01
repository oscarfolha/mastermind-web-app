import { MAX_GUESSES } from '../shared/game.js';
import type { RoomView, RoundView } from '../shared/protocol.js';
import { useT } from './i18n.js';

/** O resultado de um contra um, do teu lado primeiro; null com mais jogadores. */
export function duelScore(room: RoomView) {
  const you = room.players.find((p) => p.id === room.you);
  const other = room.players.find((p) => p.id !== room.you);
  return room.players.length === 2 && you && other ? { you, other } : null;
}

export function Ranking({ room }: { room: RoomView }) {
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
            <span className="wins">{t.points(p.wins)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Round({ round }: { round: RoundView }) {
  const t = useT();
  const { winners } = round;
  return (
    <li className="round">
      <h3>
        {t.round(round.number)}
        {!winners && <small>{t.roundOpen}</small>}
        {winners?.length === 0 && <small>{t.roundTie}</small>}
      </h3>
      <ul>
        {round.scores.map((s) => (
          <li key={s.id} data-won={winners?.includes(s.id) || undefined}>
            <span className="who">{s.name}</span>
            {winners?.includes(s.id) && <span className="point">+1</span>}
            <span className="tries">
              {s.tries.length === 0 ? t.noGuesses : s.tries.map((n) => `${n ?? '–'}/${MAX_GUESSES}`).join(' + ')}
            </span>
          </li>
        ))}
      </ul>
    </li>
  );
}

/** Quem vai à frente, os pontos e as rondas, da mais recente para a mais antiga. */
export function Standings({ room }: { room: RoomView }) {
  const t = useT();
  const duel = duelScore(room);
  const headline = () => {
    if (!duel) return null;
    const [first, second] = [duel.you, duel.other].toSorted((a, b) => b.wins - a.wins);
    const score = `${first!.wins}-${second!.wins}`;
    return first!.wins === second!.wins ? t.tied(score) : t.leading(first!.name, score);
  };
  return (
    <section className="standings">
      {duel && <p className="headline">{headline()}</p>}
      <Ranking room={room} />
      {room.rounds.length === 0
        ? <p className="standings-help">{t.roundHelp}</p>
        : <ol className="rounds">{room.rounds.toReversed().map((r) => <Round key={r.number} round={r} />)}</ol>}
    </section>
  );
}
