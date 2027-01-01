import { expect, test } from '@playwright/test';
import { chip, createRoom, joinByLink, opponent, shot, slot, solve, tapGuess } from './helpers.js';

test('corrida: cada um no seu tabuleiro, ganha o primeiro', async ({ page, browser }) => {
  const code = await createRoom(page, 'Ana');
  const rui = await opponent(browser);
  await joinByLink(rui, code, 'Rui');
  await page.getByRole('radio', { name: 'Corrida' }).click();
  await expect(rui.getByRole('radio', { name: 'Corrida' })).toBeChecked();
  await shot(page, '12-opcoes');
  await page.getByRole('button', { name: 'Começar jogo' }).click();

  // Uma jogada qualquer; acertar logo à primeira é 1 em milhares.
  await tapGuess(rui, ['branco', 'branco', 'rosa', 'rosa']);
  await expect(page.locator('.rivals li')).toContainText('1/12');
  await expect(page.locator('.board li').first().getByRole('img')).toHaveAccessibleName('vazio, vazio, vazio, vazio');

  await solve(page, 'pares', async (n) => {
    if (n === 1) await shot(page, '13-corrida');
  });
  await expect(page.getByText('Ganhaste a corrida!')).toBeVisible();
  await expect(rui.getByText('Ana descobriu primeiro')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Classificação 1-0' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nova corrida' })).toBeEnabled();
});

test('tempo por jogada: quando acaba, perde-se a tentativa', async ({ page }) => {
  test.setTimeout(70_000);
  await page.goto('/');
  await page.getByRole('button', { name: 'Jogar sozinho' }).click();
  await page.getByRole('radio', { name: '30 s' }).click();
  await expect(page.getByRole('radio', { name: '30 s' })).toBeChecked();
  await page.getByRole('button', { name: 'Começar jogo' }).click();
  await expect(page.getByRole('timer')).toHaveText(/0:(30|2\d)/);
  await chip(page, 'Azul').click();
  await expect(page.getByText('Tentativa 2 de 12')).toBeVisible({ timeout: 40_000 });
  await expect(page.locator('.board li').first().getByRole('img', { name: 'Tempo esgotado' })).toHaveCount(2);
  await expect(page.getByRole('timer')).toHaveText(/0:(30|2\d)/);
});

test('corrida com tempo cabe num ecrã pequeno', async ({ page, browser }) => {
  test.skip(test.info().project.name === 'computador');
  await page.setViewportSize({ width: 360, height: 640 });
  const code = await createRoom(page, 'Ana');
  await joinByLink(await opponent(browser), code, 'Rui');
  await page.getByRole('radio', { name: 'Corrida' }).click();
  await page.getByRole('radio', { name: '2 min' }).click();
  await page.getByRole('button', { name: 'Começar jogo' }).click();
  await expect(chip(page, 'Amarelo')).toBeInViewport({ ratio: 1 });
  await expect(slot(page, 4)).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Jogar', exact: true })).toBeInViewport({ ratio: 1 });
  await shot(page, '14-corrida-pequeno');

  // O pior caso: corrida, com tempo e com as notas abertas e preenchidas.
  await page.getByRole('button', { name: 'Notas', exact: true }).click();
  const write = async (zone: string, colors: string[]) => {
    await page.getByRole('button', { name: zone, exact: true }).click();
    for (const color of colors) await chip(page, color).click();
  };
  await write('Notas do buraco 1', ['Azul', 'Verde']);
  await write('Fora', ['Branco', 'Cinzento']);
  await write('Dentro', ['Rosa', 'Amarelo', 'Laranja']);
  await write('Certa no buraco 2', ['Vermelho']);
  await expect(page.locator('.board li').first()).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Jogar', exact: true })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  await shot(page, '17-notas-pequeno');
});
