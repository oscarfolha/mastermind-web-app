import { useSyncExternalStore } from 'react';
import { useT } from './i18n.js';

/** Só o Chrome e parecidos o enviam; ainda não está nos tipos do TypeScript. */
interface InstallEvent extends Event {
  prompt(): Promise<unknown>;
}

let pending: InstallEvent | null = null;
const listeners = new Set<() => void>();
const set = (event: InstallEvent | null) => {
  pending = event;
  listeners.forEach((notify) => notify());
};
// Chega uma só vez, às vezes antes de haver ecrã: por isso fica aqui e não num componente.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  set(e as InstallEvent);
});
window.addEventListener('appinstalled', () => set(null));

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => void listeners.delete(notify);
};
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || 'standalone' in navigator && navigator.standalone === true;
const isApple = () => /iPhone|iPad/.test(navigator.userAgent);

export function Install() {
  const t = useT();
  const event = useSyncExternalStore(subscribe, () => pending);
  if (isInstalled()) return null;
  if (event) {
    return (
      <button
        type="button" className="quiet"
        onClick={() => {
          // Cada evento só serve para um pedido.
          set(null);
          void event.prompt();
        }}
      >
        {t.install}
      </button>
    );
  }
  // No iPhone nenhuma página pode pedir a instalação: resta explicar.
  return isApple() ? <details className="install"><summary>{t.install}</summary><p>{t.installApple}</p></details> : null;
}
