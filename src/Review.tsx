import { useState } from 'react';
import type { Guess, Mode } from '../shared/game.js';
import { review } from '../shared/review.js';
import { useT } from './i18n.js';
import { PegRow } from './Peg.js';

function Steps({ guesses, mode }: { guesses: Guess[]; mode: Mode }) {
  const t = useT();
  const { steps, best } = review(guesses, mode);
  return (
    <>
      <p>{t.reviewHelp(steps[0]?.before ?? 0)}</p>
      <ol>
        {guesses.map((g, i) => (
          <li key={i} data-best={i === best || undefined}>
            <span className="place">{i + 1}</span>
            <PegRow slots={g.code} />
            <span className="left">{t.keysLeft(steps[i]!.after)}</span>
            {i === best && <span className="point">{t.bestGuess}</span>}
          </li>
        ))}
      </ol>
    </>
  );
}

/** Só faz as contas quando se abre. */
export function Review({ guesses, mode }: { guesses: Guess[]; mode: Mode }) {
  const t = useT();
  const [isOpen, setOpen] = useState(false);
  return (
    <details className="review" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{t.review}</summary>
      {isOpen && <Steps guesses={guesses} mode={mode} />}
    </details>
  );
}
