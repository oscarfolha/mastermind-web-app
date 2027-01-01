import type { Color, Slot } from '../shared/game.js';
import { useT } from './i18n.js';

/** Um símbolo por cor, para quem não as distingue bem. */
const SYMBOLS: Record<Color, string> = {
  branco: 'M12 5a7 7 0 1 0 .01 0Z',
  cinzento: 'M6 6h12v12H6Z',
  laranja: 'M12 5l8 14H4Z',
  rosa: 'M12 20C4 14 4 10 4 9a4 4 0 0 1 8-1.500a4 4 0 0 1 8 1.500c0 1 0 5-8 11Z',
  vermelho: 'M9.500 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500Z',
  azul: 'M12 3s7 8 7 12a7 7 0 0 1-14 0c0-4 7-12 7-12Z',
  verde: 'M12 3l8 9-8 9-8-9Z',
  amarelo: 'M12 2.500l2.900 6.300 6.800.800-5 4.700 1.300 6.800-6-3.400-6 3.400 1.300-6.800-5-4.700 6.800-.800Z',
};

/** Decorativo: quem o usa é que dá o nome acessível. */
export function Peg({ color }: { color: Color }) {
  return (
    <span className="peg" data-color={color} aria-hidden="true">
      <svg viewBox="0 0 24 24"><path d={SYMBOLS[color]} /></svg>
    </span>
  );
}

export function PegRow({ slots, label }: { slots: readonly Slot[]; label?: string }) {
  const t = useT();
  const names = slots.map((s) => (s ? t.colors[s] : t.empty)).join(', ');
  return (
    <span className="peg-row" role="img" aria-label={label ? `${label}: ${names}` : names}>
      {slots.map((s, i) => <span className="hole" key={i}>{s && <Peg color={s} />}</span>)}
    </span>
  );
}

export function Clue({ kind, value, missed }: { kind: 'colors' | 'positions'; value: number | null; missed?: boolean }) {
  const t = useT();
  if (value === null) return <span className="clue" aria-hidden="true" />;
  if (missed) return <span className="clue missed" role="img" aria-label={t.missed} title={t.missed}>–</span>;
  const label = kind === 'colors' ? t.colorsRight(value) : t.positionsRight(value);
  return <span className={`clue ${kind}`} role="img" aria-label={label} title={label}>{value}</span>;
}
