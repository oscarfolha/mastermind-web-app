/** Sons sintetizados (não há ficheiros para descarregar) e vibração. */
import { load, save } from './storage.js';

type Effect = 'place' | 'clue' | 'turn' | 'win' | 'lose';
/** Frequência em Hz, início e duração em segundos. */
type Note = [frequency: number, start: number, duration: number];

const SOUNDS: Record<Effect, { wave: OscillatorType; volume: number; notes: Note[]; buzz: number | number[] }> = {
  place: { wave: 'sine', volume: 0.12, notes: [[520, 0, 0.06]], buzz: 8 },
  clue: { wave: 'triangle', volume: 0.14, notes: [[392, 0, 0.09], [523, 0.09, 0.14]], buzz: 20 },
  turn: { wave: 'triangle', volume: 0.14, notes: [[659, 0, 0.1], [784, 0.11, 0.18]], buzz: [30, 60, 30] },
  win: { wave: 'triangle', volume: 0.2, notes: [[523, 0, 0.13], [659, 0.12, 0.13], [784, 0.24, 0.13], [1047, 0.36, 0.45]], buzz: [40, 50, 40, 50, 140] },
  lose: { wave: 'sine', volume: 0.16, notes: [[330, 0, 0.18], [262, 0.18, 0.4]], buzz: 120 },
};

let muted = load('muted') === '1';
let context: AudioContext | null = null;

export const isMuted = () => muted;
export function setMuted(value: boolean): void {
  muted = value;
  save('muted', value ? '1' : null);
}

/** Os browsers só deixam tocar som depois de um toque, por isso o áudio nasce no primeiro. */
function unlock(): void {
  try {
    context ??= new AudioContext();
    if (context.state !== 'running') void context.resume().catch(() => undefined);
  } catch {
    // Sem áudio o jogo funciona na mesma.
  }
}
window.addEventListener('pointerup', unlock);
window.addEventListener('keydown', unlock);

export function play(effect: Effect): void {
  if (muted) return;
  const { wave, volume, notes, buzz } = SOUNDS[effect];
  // O iPhone não tem vibração na web.
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(buzz);
  if (!context || context.state !== 'running') return;
  const now = context.currentTime;
  for (const [frequency, start, duration] of notes) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, now + start);
    gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now + start);
    oscillator.stop(now + start + duration);
  }
}
