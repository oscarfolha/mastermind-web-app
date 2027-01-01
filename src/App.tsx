import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { ErrorCode } from '../shared/protocol.js';
import { Home } from './Home.js';
import { I18nContext, LANGS, MESSAGES, detectLang, isLang, type Lang } from './i18n.js';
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

const subscribeHash = (notify: () => void) => {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
};

/** Tira o # do endereço e avisa a app, porque o replaceState sozinho não dispara hashchange. */
const closeRules = () => {
  history.replaceState(null, '', location.pathname + location.search);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
};

export function App() {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = load('lang');
    return isLang(saved) ? saved : detectLang(navigator.languages);
  });
  const [theme, setTheme] = useState(() => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'));
  const [session, setSession] = useState(savedSession);
  const [error, setError] = useState<ErrorCode | null>(null);
  const showRules = useSyncExternalStore(subscribeHash, () => location.hash === '#regras');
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
          className="theme"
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
      {showRules && <Rules onBack={closeRules} />}
      {/* Fica montado por baixo das regras, para não perder a chave a meio. */}
      <div className="stage" hidden={showRules}>
        {session
          ? <Room key={session.token} session={session} onGone={exit} />
          : <Home key={error} initialCode={codeInUrl()} initialError={error} onEnter={enter} />}
      </div>
    </I18nContext>
  );
}
