import { COLORS } from '../shared/game.js';
import { Peg } from './Peg.js';

/** Peças do jogo a cair. Posições fixas mas espalhadas, para não mudarem a cada desenho. */
const PIECES = Array.from({ length: 80 }, (_, i) => ({
  color: COLORS[i % COLORS.length]!,
  left: (i * 37) % 100,
  size: 0.9 + ((i * 7) % 5) * 0.22,
  delay: ((i * 13) % 12) / 10,
  duration: 2.2 + ((i * 5) % 7) / 5,
}));

export function Confetti({ isBig = false }: { isBig?: boolean }) {
  return (
    <div className="confetti" aria-hidden="true">
      {(isBig ? PIECES : PIECES.slice(0, 32)).map((p, i) => (
        <span
          key={i}
          style={{ left: `${p.left}%`, width: `${p.size}rem`, animationDelay: `${p.delay}s`, animationDuration: `${p.duration}s` }}
        >
          <Peg color={p.color} />
        </span>
      ))}
    </div>
  );
}
