import { expect, test } from '@playwright/test';
import { COLORS, isValidCode, score, type Color } from '../shared/game.js';
import { MESSAGES } from '../src/i18n.js';
import { chip, shot } from './helpers.js';

const ALL = COLORS.flatMap((a) => COLORS.flatMap((b) => COLORS.flatMap((c) => COLORS.map((d): Color[] => [a, b, c, d]))));

test('sozinho: resolver a chave só com as pistas, recarregar e jogar outra vez', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Jogar sozinho' }).click();
  await page.getByRole('radio', { name: 'Nunca repete' }).click();
  await expect(page.getByRole('radio', { name: 'Nunca repete' })).toBeChecked();
  await page.getByRole('button', { name: 'Começar jogo' }).click();

  // Cada jogada é compatível com todas as pistas já dadas, por isso chega sempre à chave.
  let candidates = ALL.filter((c) => isValidCode(c, 'unicas'));
  for (let n = 0; n < 12; n++) {
    await expect(page.getByText(`Tentativa ${n + 1} de 12`)).toBeVisible();
    const code = candidates[Math.floor(candidates.length / 2)]!;
    for (const color of code) await chip(page, MESSAGES.pt.colors[color]).click();
    if (n === 1) await shot(page, '10-sozinho');
    await page.getByRole('button', { name: 'Jogar', exact: true }).click();

    const row = page.locator('.board li').nth(n);
    const read = async (label: string) => Number(await row.getByRole('img', { name: label }).innerText());
    const clues = { colors: await read('Cores certas'), positions: await read('Posições certas') };
    if (clues.positions === 4) break;
    candidates = candidates.filter((c) => {
      const s = score(c, code);
      return s.colors === clues.colors && s.positions === clues.positions;
    });
    if (n === 0) await page.reload();
  }
  await expect(page.getByText('Descobriste a chave!')).toBeVisible();
  await expect(page.getByText('Ganhaste 1 de 1')).toBeVisible();
  await page.getByRole('button', { name: 'Jogar outra vez' }).click();
  await expect(page.getByText('Tentativa 1 de 12')).toBeVisible();

  page.on('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Terminar' }).click();
  await expect(page.getByRole('button', { name: 'Criar sala' })).toBeVisible();
});
