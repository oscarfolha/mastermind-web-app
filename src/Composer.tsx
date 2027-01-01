import { useRef, useState, type PointerEvent } from 'react';
import { COLORS, placeColor, remaining, swapSlots, type Color, type Draft, type Mode } from '../shared/game.js';
import { play } from './effects.js';
import { useT } from './i18n.js';
import { Peg } from './Peg.js';

interface Drag {
  color: Color;
  /** Buraco de origem, ou null se vem da paleta. */
  from: number | null;
  x: number;
  y: number;
  over: number | null;
}

/** Abaixo disto é um toque; acima, um arrasto. */
const DRAG_THRESHOLD = 6;

/**
 * Montar quatro cores a arrastar. Usa Pointer Events porque o drag and drop nativo do HTML
 * não funciona com o dedo no Chrome do Android.
 */
export function Composer({ draft, mode, onChange }: { draft: Draft; mode: Mode; onChange: (draft: Draft) => void }) {
  const t = useT();
  const [drag, setDrag] = useState<Drag | null>(null);
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const wasDragged = useRef(false);
  const slots = useRef<(HTMLButtonElement | null)[]>([]);

  const change = (next: Draft) => {
    if (next === draft) return;
    play('place');
    onChange(next);
  };

  /** O buraco mais próximo do dedo, com folga: não é preciso acertar em cheio. */
  const slotAt = (x: number, y: number): number | null => {
    let best: number | null = null;
    let bestDistance = Infinity;
    slots.current.forEach((el, i) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const distance = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      if (distance < r.width * 0.85 && distance < bestDistance) {
        best = i;
        bestDistance = distance;
      }
    });
    return best;
  };

  const draggable = (color: Color | null, from: number | null) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      wasDragged.current = false;
      if (!color || e.button !== 0 || start.current) return;
      start.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent) => {
      const s = start.current;
      if (!s || s.id !== e.pointerId || !color) return;
      if (!wasDragged.current && Math.hypot(e.clientX - s.x, e.clientY - s.y) < DRAG_THRESHOLD) return;
      wasDragged.current = true;
      setDrag({ color, from, x: e.clientX, y: e.clientY, over: slotAt(e.clientX, e.clientY) });
    },
    onPointerUp: (e: PointerEvent) => {
      if (start.current?.id !== e.pointerId) return;
      start.current = null;
      setDrag(null);
      if (!wasDragged.current || !color) return;
      const target = slotAt(e.clientX, e.clientY);
      if (from === null) {
        if (target !== null) change(placeColor(draft, target, color, mode));
      } else if (target === null) {
        change(draft.with(from, null));
      } else if (target !== from) {
        change(swapSlots(draft, from, target));
      }
    },
    onPointerCancel: () => {
      start.current = null;
      setDrag(null);
    },
  });

  /** O clique que o browser dispara no fim de um arrasto não conta como toque. */
  const onTap = (action: () => void) => () => {
    if (!wasDragged.current) action();
    wasDragged.current = false;
  };

  return (
    <div className="composer">
      <div className="slots">
        {draft.map((color, i) => (
          <button
            key={i}
            type="button"
            ref={(el) => {
              slots.current[i] = el;
            }}
            className="slot hole"
            data-over={drag?.over === i || undefined}
            data-lifted={drag?.from === i || undefined}
            aria-label={`${t.hole(i + 1)}: ${color ? t.colors[color] : t.empty}`}
            {...draggable(color, i)}
            onClick={onTap(() => change(color ? draft.with(i, null) : draft))}
          >
            {color && <Peg color={color} />}
          </button>
        ))}
      </div>
      <p className="hint">{t.dragHint}</p>
      <div className="palette">
        {COLORS.map((color) => {
          const left = remaining(draft, color, mode);
          return (
            <button
              key={color}
              type="button"
              className="chip"
              disabled={left <= 0}
              aria-label={t.colors[color]}
              {...draggable(color, null)}
              onClick={onTap(() => {
                const free = draft.indexOf(null);
                if (free >= 0) change(placeColor(draft, free, color, mode));
              })}
            >
              <Peg color={color} />
            </button>
          );
        })}
      </div>
      {drag && (
        <span className="ghost" style={{ transform: `translate(${drag.x}px, ${drag.y}px)` }}>
          <Peg color={drag.color} />
        </span>
      )}
    </div>
  );
}
