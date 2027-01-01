import { useRef, useState, type PointerEvent } from 'react';
import { COLORS, placeColor, remaining, swapSlots, type Color, type Draft, type Mode } from '../shared/game.js';
import { IN, OUT, SURE, addNote, emptyNotes, hasSure, removeNote, type Notes } from '../shared/notes.js';
import { play } from './effects.js';
import { useT } from './i18n.js';
import { Peg } from './Peg.js';

/** Um sítio onde se pode largar uma cor: um buraco da jogada ou uma zona das notas. */
interface Place {
  kind: 'slot' | 'note';
  index: number;
}

interface Drag {
  color: Color;
  /** De onde vem, ou null se vem da paleta. */
  from: Place | null;
  x: number;
  y: number;
  over: Place | null;
}

interface Props {
  draft: Draft;
  mode: Mode;
  onChange: (draft: Draft) => void;
  /** Só para quem adivinha. Fechadas, mostram apenas as certezas. */
  notes?: Notes | undefined;
  isOpen?: boolean;
  onNotes?: (notes: Notes) => void;
}

const isAt = (place: Place | null | undefined, kind: Place['kind'], index: number) => place?.kind === kind && place.index === index;

/** Abaixo disto é um toque; acima, um arrasto. */
const DRAG_THRESHOLD = 6;

/**
 * Montar quatro cores a arrastar. Usa Pointer Events porque o drag and drop nativo do HTML
 * não funciona com o dedo no Chrome do Android.
 */
export function Composer({ draft, mode, onChange, notes, isOpen = false, onNotes }: Props) {
  const t = useT();
  const [drag, setDrag] = useState<Drag | null>(null);
  /** Zona das notas escolhida: as cores em que tocas vão para lá, em vez de irem para a jogada. */
  const [writing, setWriting] = useState<number | null>(null);
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const wasDragged = useRef(false);
  const slots = useRef<(HTMLButtonElement | null)[]>([]);
  const zones = useRef<(HTMLDivElement | null)[]>([]);
  const showSure = !!notes && (isOpen || hasSure(notes));
  const zone = showSure && (isOpen || (writing ?? 0) >= IN) ? writing : null;

  const change = (next: Draft) => {
    if (next === draft) return;
    play('place');
    onChange(next);
  };
  const changeNotes = (next: Notes) => {
    play('place');
    onNotes?.(next);
  };

  /** A zona debaixo do dedo ou, senão, o buraco mais próximo, com folga: não é preciso acertar em cheio. */
  const placeAt = (x: number, y: number): Place | null => {
    const index = zones.current.findIndex((el) => {
      const r = el?.getBoundingClientRect();
      return r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    });
    if (index >= 0) return { kind: 'note', index };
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
    return best === null ? null : { kind: 'slot', index: best };
  };

  const drop = (color: Color, from: Place | null, to: Place | null) => {
    if (from && to && isAt(from, to.kind, to.index)) return;
    if (to?.kind === 'note') {
      const base = from?.kind === 'note' ? removeNote(notes!, from.index, color) : notes!;
      changeNotes(addNote(base, to.index, color));
      if (from?.kind === 'slot') change(draft.with(from.index, null));
    } else if (to) {
      // Das notas para a jogada vai uma cópia: a nota continua lá.
      change(from?.kind === 'slot' ? swapSlots(draft, from.index, to.index) : placeColor(draft, to.index, color, mode));
    } else if (from?.kind === 'slot') {
      change(draft.with(from.index, null));
    } else if (from) {
      changeNotes(removeNote(notes!, from.index, color));
    }
  };

  const draggable = (color: Color | null, from: Place | null) => ({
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
      setDrag({ color, from, x: e.clientX, y: e.clientY, over: placeAt(e.clientX, e.clientY) });
    },
    onPointerUp: (e: PointerEvent) => {
      if (start.current?.id !== e.pointerId) return;
      start.current = null;
      setDrag(null);
      if (wasDragged.current && color) drop(color, from, placeAt(e.clientX, e.clientY));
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

  const tapColor = (color: Color) => {
    if (notes && zone !== null) {
      changeNotes(notes[zone]!.includes(color) ? removeNote(notes, zone, color) : addNote(notes, zone, color));
      // Uma posição certa só leva uma cor: fica feita, e o toque seguinte volta à jogada.
      if (zone >= SURE) setWriting(null);
      return;
    }
    const free = draft.indexOf(null);
    if (free >= 0) change(placeColor(draft, free, color, mode));
  };

  const zoneName = (i: number) => (i === OUT ? t.notesOut : i === IN ? t.notesIn : i >= SURE ? t.notesSureFor(i - SURE + 1) : t.notesFor(i + 1));
  const noteZone = (i: number) => (
    <div
      key={i}
      ref={(el) => {
        zones.current[i] = el;
      }}
      className="note-zone"
      data-zone={i}
      data-over={isAt(drag?.over, 'note', i) || undefined}
      data-writing={zone === i || undefined}
    >
      <button type="button" className="note-name" aria-pressed={zone === i} aria-label={zoneName(i)} onClick={() => setWriting(zone === i ? null : i)}>
        {i === OUT || i === IN ? zoneName(i) : i >= SURE ? i - SURE + 1 : i + 1}
      </button>
      {notes![i]!.map((color) => (
        <button
          key={color} type="button" className="note" aria-label={`${zoneName(i)}: ${t.colors[color]}`}
          data-lifted={(isAt(drag?.from, 'note', i) && drag?.color === color) || undefined}
          {...draggable(color, { kind: 'note', index: i })}
          onClick={onTap(() => changeNotes(removeNote(notes!, i, color)))}
        >
          <Peg color={color} />
        </button>
      ))}
    </div>
  );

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
            data-over={isAt(drag?.over, 'slot', i) || undefined}
            data-lifted={isAt(drag?.from, 'slot', i) || undefined}
            aria-label={`${t.hole(i + 1)}: ${color ? t.colors[color] : t.empty}`}
            {...draggable(color, { kind: 'slot', index: i })}
            onClick={onTap(() => change(color ? draft.with(i, null) : draft))}
          >
            {color && <Peg color={color} />}
          </button>
        ))}
      </div>
      {isOpen && notes && (
        <div className="notes" role="group" aria-label={t.notes}>{draft.map((_, i) => noteZone(i))}</div>
      )}
      {showSure && (
        <div className="sure" role="group" aria-label={t.notesSure}>
          <div className="sure-spots">
            <small aria-hidden="true">{t.notesSure}</small>
            {draft.map((_, i) => noteZone(SURE + i))}
          </div>
          {noteZone(IN)}
        </div>
      )}
      {isOpen && notes && (
        <div className="note-last">
          {noteZone(OUT)}
          <button type="button" className="quiet" disabled={!notes.some((z) => z.length > 0)} onClick={() => changeNotes(emptyNotes())}>
            {t.notesClear}
          </button>
        </div>
      )}
      {!showSure && <p className="hint">{t.dragHint}</p>}
      <div className="palette">
        {COLORS.map((color) => {
          const isSpent = remaining(draft, color, mode) <= 0;
          return (
            <button
              key={color}
              type="button"
              className="chip"
              // Com as notas abertas, uma cor gasta na jogada ainda pode ir para as notas.
              disabled={isSpent && !isOpen && zone === null}
              data-spent={(isSpent && zone === null) || undefined}
              data-out={(isOpen && notes?.[OUT]!.includes(color)) || undefined}
              aria-label={t.colors[color]}
              {...draggable(color, null)}
              onClick={onTap(() => tapColor(color))}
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
