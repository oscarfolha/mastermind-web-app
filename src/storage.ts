/** localStorage que não rebenta quando o browser o bloqueia. */
const key = (name: string) => `mastermind:${name}`;

export function load(name: string): string | null {
  try {
    return localStorage.getItem(key(name));
  } catch {
    return null;
  }
}

export function save(name: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key(name));
    else localStorage.setItem(key(name), value);
  } catch {
    // Sem armazenamento o jogo funciona na mesma; só não sobrevive a recarregar.
  }
}
