import { expect, test } from '@playwright/test';
import { chip, drag, shot, slot, tapGuess } from './helpers.js';

test('notas: guardar cores por buraco, excluir, usar na jogada e recarregar', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Jogar sozinho' }).click();
  await page.getByRole('button', { name: 'Começar jogo' }).click();
  await tapGuess(page, ['azul', 'azul', 'rosa', 'verde']);
  await expect(page.getByText('Tentativa 2 de 12')).toBeVisible();
  await page.getByRole('button', { name: 'Notas', exact: true }).click();

  const zones = page.locator('.note-zone');
  const note = (name: string) => page.getByRole('button', { name, exact: true });
  await drag(page, chip(page, 'Azul'), zones.nth(0));
  await drag(page, chip(page, 'Rosa'), zones.nth(0));
  await drag(page, chip(page, 'Verde'), zones.nth(2));
  await drag(page, chip(page, 'Cinzento'), zones.nth(4));
  await expect(note('Notas do buraco 1: Azul')).toBeVisible();
  await expect(note('Fora: Cinzento')).toBeVisible();

  // Da nota para a jogada vai uma cópia; de coluna para coluna, muda de sítio.
  await drag(page, note('Notas do buraco 1: Azul'), slot(page, 1));
  await expect(slot(page, 1)).toHaveAccessibleName('Buraco 1: Azul');
  await drag(page, note('Notas do buraco 1: Azul'), zones.nth(1));
  await expect(note('Notas do buraco 1: Azul')).toBeHidden();
  await expect(note('Notas do buraco 2: Azul')).toBeVisible();

  // Sem arrastar: escolhe-se a coluna e toca-se nas cores.
  await note('Notas do buraco 4').click();
  await chip(page, 'Laranja').click();
  await chip(page, 'Amarelo').click();
  await note('Notas do buraco 4').click();
  await expect(note('Notas do buraco 4: Laranja')).toBeVisible();
  await expect(slot(page, 2)).toHaveAccessibleName('Buraco 2: vazio');
  await shot(page, '16-notas');

  await expect(page.locator('.board li').nth(1).getByRole('img')).toHaveAccessibleName('Azul, vazio, vazio, vazio');
  await page.reload();
  await expect(note('Notas do buraco 2: Azul')).toBeVisible();
  await note('Fora: Cinzento').click();
  await expect(note('Fora: Cinzento')).toBeHidden();
  await page.getByRole('button', { name: 'Limpar' }).click();
  await expect(page.locator('.note')).toHaveCount(0);
});
