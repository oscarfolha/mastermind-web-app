import { describe, expect, it } from 'vitest';
import { MESSAGES, detectLang } from '../src/i18n.js';

describe('línguas', () => {
  it('escolhe a primeira que suportamos, ou inglês', () => {
    expect(detectLang(['de-DE', 'fr-CA', 'pt-PT'])).toBe('fr');
    expect(detectLang(['pt-PT'])).toBe('pt');
    expect(detectLang(['ja'])).toBe('en');
  });
  it('nenhum texto ficou vazio', () => {
    const check = (value: unknown, path: string): void => {
      if (typeof value === 'string') expect(value.trim(), path).not.toBe('');
      else if (typeof value === 'object' && value) Object.entries(value).forEach(([k, v]) => check(v, `${path}.${k}`));
    };
    check(MESSAGES, '');
  });
});
