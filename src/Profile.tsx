import { useEffect, useRef, useState, type FormEvent } from 'react';
import { dailyStreak, formatKey, parseKey, type ProfileView } from '../shared/profile.js';
import type { ErrorCode } from '../shared/protocol.js';
import { RequestError, callApi } from './api.js';
import { useT } from './i18n.js';
import { savedKey, setKey, useProfile, useToday } from './useProfile.js';

/** Um mês do desafio: o número de tentativas nos dias em que descobriste, um traço nos que falhaste. */
function Calendar({ days, today }: { days: ProfileView['days']; today: string }) {
  const t = useT();
  const [month, setMonth] = useState(today.slice(0, 7));
  const first = new Date(`${month}-01T00:00:00Z`);
  const shift = (by: number) => new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + by, 1)).toISOString().slice(0, 7);
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const format = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(t.locale, { ...options, timeZone: 'UTC' }).format(date);
  // 4 de janeiro de 2027 é uma segunda-feira.
  const weekdays = Array.from({ length: 7 }, (_, i) => format(new Date(Date.UTC(2027, 0, 4 + i)), { weekday: 'narrow' }));
  const oldest = Object.keys(days).sort()[0]?.slice(0, 7) ?? month;
  return (
    <div className="calendar">
      <div className="calendar-month">
        <button type="button" className="icon" aria-label={t.previousMonth} disabled={month <= oldest} onClick={() => setMonth(shift(-1))}>‹</button>
        <strong aria-live="polite">{format(first, { month: 'long', year: 'numeric' })}</strong>
        <button type="button" className="icon" aria-label={t.nextMonth} disabled={month >= today.slice(0, 7)} onClick={() => setMonth(shift(1))}>›</button>
      </div>
      <ol>
        {weekdays.map((d, i) => <li key={`w${i}`} className="weekday" aria-hidden="true">{d}</li>)}
        {Array.from({ length }, (_, i) => {
          const day = `${month}-${String(i + 1).padStart(2, '0')}`;
          const tries = days[day];
          const state = tries === undefined ? undefined : tries === null ? 'failed' : 'solved';
          const label = `${format(new Date(`${day}T00:00:00Z`), { day: 'numeric', month: 'long' })}: ${t.dayResult(tries)}`;
          return (
            <li
              key={day} data-state={state} data-today={day === today || undefined} aria-label={label} title={label}
              style={i === 0 ? { gridColumnStart: ((first.getUTCDay() + 6) % 7) + 1 } : undefined}
            >
              <small>{i + 1}</small>
              {state && <b>{tries ?? '–'}</b>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Code({ hasHistory, onChange }: { hasHistory: boolean; onChange: () => void }) {
  const t = useT();
  const key = savedKey();
  const [isShown, setShown] = useState(false);
  const [typed, setTyped] = useState('');
  const [message, setMessage] = useState<ErrorCode | 'offline' | 'unknownKey' | 'done' | null>(null);

  const attempt = async (work: () => Promise<void>) => {
    setMessage(null);
    try {
      await work();
    } catch (e) {
      setMessage(e instanceof RequestError ? e.code : 'unknown');
    }
  };
  const use = (e: FormEvent) => {
    e.preventDefault();
    void attempt(async () => {
      const next = parseKey(typed);
      if (!next) return setMessage('badKey');
      // Um código mal copiado não pode trocar o teu por um vazio.
      if (!(await callApi({ type: 'profile', key: next })).profile) return setMessage('unknownKey');
      if (hasHistory && next !== key && !window.confirm(t.replaceKeyConfirm)) return;
      setKey(next);
      setTyped('');
      setShown(false);
      setMessage('done');
      onChange();
    });
  };
  const forget = () => {
    if (!key || !window.confirm(t.forgetConfirm)) return;
    void attempt(async () => {
      await callApi({ type: 'forget', key });
      setKey(null);
      onChange();
    });
  };
  const text = { unknownKey: t.unknownKey, done: t.keyDone, offline: t.offline };
  return (
    <section className="personal-code">
      <h2>{t.yourKey}</h2>
      <p>{t.keyHelp}</p>
      {key && (isShown
        ? <output data-testid="key">{formatKey(key)}</output>
        : <button type="button" className="secondary" onClick={() => setShown(true)}>{t.showKey}</button>)}
      <form onSubmit={use}>
        <label>
          {t.otherKey}
          <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="XXXX-XXXX-XXXX" />
        </label>
        <button type="submit" className="secondary" disabled={!typed.trim()}>{t.useKey}</button>
      </form>
      {message && (
        <p className={message === 'done' ? undefined : 'form-error'} role={message === 'done' ? 'status' : 'alert'}>
          {message in text ? text[message as keyof typeof text] : t.errors[message as ErrorCode]}
        </p>
      )}
      {key && <button type="button" className="quiet" onClick={forget}>{t.forget}</button>}
    </section>
  );
}

export function Profile({ onBack }: { onBack: () => void }) {
  const t = useT();
  const [version, setVersion] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus();
  }, []);
  return (
    <main className="rules profile">
      <button className="quiet" onClick={onBack}>← {t.back}</button>
      <h1 ref={title} tabIndex={-1}>{t.history}</h1>
      <History key={version} onChange={() => setVersion((v) => v + 1)} />
    </main>
  );
}

function History({ onChange }: { onChange: () => void }) {
  const t = useT();
  const profile = useProfile();
  const today = useToday();
  if (profile === undefined) return <p role="status">{t.loadingHistory}</p>;
  if (profile === null) return <p role="alert">{t.offlineHistory}</p>;
  const { rivals, days } = profile;
  const { current, best } = dailyStreak(days, today);
  return (
    <>
      <section>
        <h2>{t.daily}</h2>
        <p className="streak"><strong>🔥 {t.days(current)}</strong> <span>{t.bestStreak(t.days(best))}</span></p>
        <Calendar days={days} today={today} />
      </section>
      <section>
        <h2>{t.versus}</h2>
        {rivals.length === 0 ? <p>{t.noRivals}</p> : (
          <ul className="versus">
            {rivals.map((r) => (
              <li key={r.id}>
                <span className="who">{r.name}</span>
                <strong>{r.won}-{r.lost}</strong>
                <small>{[
                  r.won === r.lost ? t.even : r.won > r.lost ? t.youLead : t.theyLead,
                  r.tied > 0 && t.ties(r.tied),
                  r.titles + r.lostTitles > 0 && `${t.stats.titles} ${r.titles}-${r.lostTitles}`,
                ].filter(Boolean).join(' · ')}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Code hasHistory={rivals.length > 0 || Object.keys(days).length > 0} onChange={onChange} />
    </>
  );
}

/** No fim do desafio. */
export function DailyStreak() {
  const t = useT();
  const profile = useProfile(0, 500);
  const { current } = dailyStreak(profile?.days ?? {}, useToday());
  return current > 0 ? <p className="lead">🔥 {t.streakNow(t.days(current))}</p> : null;
}
