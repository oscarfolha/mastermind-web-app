import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { ErrorCode } from '../shared/protocol.js';
import { dayOf } from '../shared/daily.js';
import { isMuted, setMuted } from './effects.js';
import { Home } from './Home.js';
import { I18nContext, LANGS, MESSAGES, detectLang, isLang, type Lang } from './i18n.js';
import { Profile } from './Profile.js';
import { Room } from './Room.js';
import { Rules } from './Rules.js';
import { load, save } from './storage.js';
import type { Session } from './useRoom.js';

const codeInUrl = () => {
  const code = new URLSearchParams(location.search).get('sala') ?? '';
  return /^\d{6}$/.test(code) ? code : '';
};

function savedSession(): Session | null {
  const code = codeInUrl();
  const token = code && load(`session:${code}`);
  return token ? { code, token } : null;
}

/** O desafio de hoje, se já o começaste neste browser. */
function savedDaily(): Session | null {
  const [day, code, token] = (load('daily') ?? '').split(' ');
  return day === dayOf(Date.now()) && code && token ? { code, token } : null;
}
const saveDaily = (s: Session) => save('daily', `${dayOf(Date.now())} ${s.code} ${s.token}`);

const subscribeHash = (notify: () => void) => {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
};

/** Tira o # do endereço e avisa a app, porque o replaceState sozinho não dispara hashchange. */
const closePage = () => {
  history.replaceState(null, '', location.pathname + location.search);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
};

export function App() {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = load('lang');
    return isLang(saved) ? saved : detectLang(navigator.languages);
  });
  const [theme, setTheme] = useState(() => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'));
  const [quiet, setQuiet] = useState(isMuted);
  const [session, setSession] = useState(savedSession);
  const [error, setError] = useState<ErrorCode | null>(null);
  const page = useSyncExternalStore(subscribeHash, () => location.hash);
  const isPage = page === '#regras' || page === '#perfil';
  const t = MESSAGES[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'light' ? '#e4edee' : '#0d2228');
  }, [theme]);

  const enter = useCallback((next: Session) => {
    save(`session:${next.code}`, next.token);
    history.replaceState(null, '', `/?sala=${next.code}`);
    setError(null);
    setSession(next);
  }, []);

  const exit = useCallback((reason: ErrorCode | null) => {
    setSession((current) => {
      if (current) save(`session:${current.code}`, null);
      // Ao desafio de hoje ainda se pode voltar.
      if (current && savedDaily()?.code !== current.code) save(`notes:${current.code}`, null);
      // Se a sala do desafio de hoje desapareceu, deixa jogar outra vez.
      if (reason && current && savedDaily()?.code === current.code) save('daily', null);
      return null;
    });
    // Quem perdeu o lugar fica com o código pronto para voltar a entrar.
    if (reason !== 'notInRoom') history.replaceState(null, '', '/');
    setError(reason);
  }, []);

  const nextTheme = theme === 'light' ? 'dark' : 'light';
  return (
    <I18nContext value={t}>
      <header className="top">
        <a className="brand" href="#regras">{t.howToPlay}</a>
        <select
          aria-label={t.language}
          value={lang}
          onChange={(e) => {
            const next = e.target.value as Lang;
            save('lang', next);
            setLang(next);
          }}
        >
          {Object.entries(LANGS).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </select>
        <button
          className="icon"
          aria-label={t.sound}
          aria-pressed={!quiet}
          onClick={() => {
            setMuted(!quiet);
            setQuiet(!quiet);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 9v6h4l6 5V4L7 9Z" />
            {quiet
              ? <path d="m16 9 1.400-1.400L19.500 9.700l2.100-2.100L23 9l-2.100 2.100L23 13.200l-1.400 1.400-2.100-2.100-2.100 2.100L16 13.200l2.100-2.100Z" />
              : <path d="M15.500 8a5 5 0 0 1 0 8v-2.200a3 3 0 0 0 0-3.600ZM15.500 3.600a9 9 0 0 1 0 16.800v-2.200a7 7 0 0 0 0-12.400Z" />}
          </svg>
        </button>
        <button
          className="icon"
          aria-label={t.theme[nextTheme]}
          onClick={() => {
            save('theme', nextTheme);
            setTheme(nextTheme);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {theme === 'light'
              ? <path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z" />
              : <path d="M12 7a5 5 0 1 0 .01 0ZM11 1h2v4h-2ZM11 19h2v4h-2ZM1 11h4v2H1ZM19 11h4v2h-4ZM4 5.400 5.400 4l2.800 2.800-1.400 1.400ZM15.800 17.200l1.400-1.400L20 18.600 18.600 20ZM4 18.600l2.800-2.800 1.400 1.400L5.400 20ZM15.800 6.800 18.600 4 20 5.400l-2.800 2.800Z" />}
          </svg>
        </button>
      </header>
      {page === '#regras' && <Rules onBack={closePage} />}
      {page === '#perfil' && <Profile onBack={closePage} />}
      {/* Fica montado por baixo das outras páginas, para não perder a chave a meio. */}
      <div className="stage" hidden={isPage}>
        {session
          ? <Room key={session.token} session={session} onGone={exit} />
          : !isPage && <Home key={error} initialCode={codeInUrl()} initialError={error} onEnter={enter} savedDaily={savedDaily} onDaily={saveDaily} />}
      </div>
    </I18nContext>
  );
}
