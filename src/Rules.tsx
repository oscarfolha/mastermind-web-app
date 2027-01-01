import { useEffect, useRef } from 'react';
import { score, type Color } from '../shared/game.js';
import type { RoomGame } from '../shared/protocol.js';
import { useT } from './i18n.js';
import { Clue, PegRow } from './Peg.js';

const SECRET: Color[] = ['vermelho', 'azul', 'verde', 'amarelo'];
const GUESS: Color[] = ['vermelho', 'verde', 'branco', 'rosa'];

export function Rules({ onBack }: { onBack: () => void }) {
  const t = useT();
  const r = t.rules;
  const clues = score(SECRET, GUESS);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus();
  }, []);

  return (
    <main className="rules">
      <button className="quiet" onClick={onBack}>← {t.back}</button>
      <h1 ref={title} tabIndex={-1}>{t.howToPlay}</h1>
      <p className="tagline">{r.intro}</p>
      <ol className="steps">
        {r.steps.map((s) => (
          <li key={s.title}>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
      <section>
        <h2>{r.exampleTitle}</h2>
        <div className="example">
          <div><span>{r.exampleSecret}</span><PegRow slots={SECRET} /></div>
          <div>
            <span>{r.exampleGuess}</span>
            <span className="example-guess">
              <Clue kind="colors" value={clues.colors} />
              <PegRow slots={GUESS} />
              <Clue kind="positions" value={clues.positions} />
            </span>
          </div>
        </div>
        <p>{r.exampleWhite}</p>
        <p>{r.exampleRed}</p>
      </section>
      <section className="room-games">
        <h2>{r.gamesTitle}</h2>
        <p>{r.gamesText}</p>
        {(Object.keys(r.games) as RoomGame[]).map((g) => <div key={g}><h3>{t.games[g]}</h3><p>{r.games[g]}</p></div>)}
      </section>
      <section><h2>{r.winTitle}</h2><p>{r.winText}</p></section>
      <section><h2>{r.modesTitle}</h2><p>{r.modesText}</p></section>
      {r.more.map((s) => <section key={s.title}><h2>{s.title}</h2><p>{s.text}</p></section>)}
      <button className="primary" onClick={onBack}>{t.back}</button>
    </main>
  );
}
