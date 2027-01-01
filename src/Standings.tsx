import { MAX_GUESSES } from '../shared/game.js';
import { pointsToWin, type PlayerView, type RoomGame, type RoomView, type RoundView } from '../shared/protocol.js';
import { wasDecidedByTime } from '../shared/rounds.js';
import { clock, useT } from './i18n.js';
import { useProfile } from './useProfile.js';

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

export function Round({ round }: { round: RoundView }) {
  const t = useT();
  const { winners } = round;
  return (
    <li className="round">
      <h3>
        {t.round(round.number)}
        {!winners && <small>{t.roundOpen}</small>}
        {winners?.length === 0 && <small>{t.roundTie}</small>}
        {winners && wasDecidedByTime(round.scores, winners) && <small>{t.byTime}</small>}
      </h3>
      <ul>
        {round.scores.map((s) => (
          <li key={s.id} data-won={winners?.includes(s.id) || undefined}>
            <span className="who">{s.name}</span>
            {winners?.includes(s.id) && <span className="point">+1</span>}
            <span className="tries">
              {s.tries.length === 0 ? t.noGuesses : s.tries.map((n) => `${n ?? '–'}/${MAX_GUESSES}`).join(' + ')}
              {s.time !== undefined && s.tries.some((n) => n !== null) && <small> {clock(s.time)}</small>}
            </span>
          </li>
        ))}
      </ul>
    </li>
  );
}

function StatsTable({ players }: { players: PlayerView[] }) {
  const t = useT();
  const rows: [string, (p: PlayerView) => string | number][] = [
    [t.stats.solved, ({ stats: s }) => `${s.solved}/${s.games}`],
    [t.stats.average, ({ stats: s }) => (s.solved ? t.decimal(s.tries / s.solved) : '–')],
    [t.stats.best, ({ stats: s }) => (s.best ? `${s.best}/${MAX_GUESSES}` : '–')],
    [t.stats.streak, ({ stats: s }) => s.bestStreak],
    [t.stats.titles, ({ stats: s }) => s.titles],
  ];
  return (
    <section className="stats">
      <h3>{t.stats.title}</h3>
      {/* Com muitos jogadores, a tabela desliza para o lado. */}
      <div>
        <table>
          <thead><tr><td />{players.map((p) => <th key={p.id} scope="col">{p.name}</th>)}</tr></thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}><th scope="row">{label}</th>{players.map((p) => <td key={p.id}>{value(p)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** O resultado entre os dois em todas as salas, não só nesta. */
function Lifetime({ you, other }: { you: PlayerView; other: PlayerView }) {
  const t = useT();
  const record = useProfile(`${you.wins}-${other.wins}-${you.stats.games}-${other.stats.games}`, 500)?.rivals.find((r) => r.id === other.profile);
  return record ? <p className="standings-help">{t.lifetime(you.name, `${record.won}-${record.lost}`, other.name)}</p> : null;
}

/** Quem vai à frente, os pontos e as rondas, da mais recente para a mais antiga. */
export function Standings({ room }: { room: RoomView }) {
  const t = useT();
  const duel = duelScore(room);
  const champion = room.players.find((p) => p.id === room.champion);
  const headline = () => {
    if (champion) return champion.id === room.you ? t.youChampion : t.champion(champion.name);
    if (!duel) return null;
    const [first, second] = [duel.you, duel.other].toSorted((a, b) => b.wins - a.wins);
    const score = `${first!.wins}-${second!.wins}`;
    return first!.wins === second!.wins ? t.tied(score) : t.leading(first!.name, score);
  };
  return (
    <section className="standings">
      {(duel || champion) && <p className="headline">{headline()}</p>}
      {duel?.other.profile && <Lifetime you={duel.you} other={duel.other} />}
      {room.bestOf > 0 && !champion && <p className="standings-help">{t.seriesHelp(pointsToWin(room.bestOf))}</p>}
      <Ranking room={room} />
      {room.rounds.length === 0
        ? <p className="standings-help">{t.gameHelp[room.game as RoomGame]}</p>
        : <ol className="rounds">{room.rounds.toReversed().map((r) => <Round key={r.number} round={r} />)}</ol>}
      {room.players.some((p) => p.stats.games > 0) && <StatsTable players={room.players} />}
    </section>
  );
}
