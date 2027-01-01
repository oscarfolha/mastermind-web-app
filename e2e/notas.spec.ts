import { expect, test } from '@playwright/test';
import { chip, drag, shot, slot, tapGuess } from './helpers.js';

test('notas: dentro, posição certa e fora, usar na jogada, fechar e recarregar', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Jogar sozinho' }).click();
  await page.getByRole('button', { name: 'Começar jogo' }).click();
  await tapGuess(page, ['azul', 'azul', 'rosa', 'verde']);
  await expect(page.getByText('Tentativa 2 de 12')).toBeVisible();
  const toggle = page.getByRole('button', { name: 'Notas', exact: true });
  await toggle.click();

  const zone = (i: number) => page.locator(`.note-zone[data-zone="${i}"]`);
  const note = (name: string) => page.getByRole('button', { name, exact: true });
  await drag(page, chip(page, 'Cinzento'), zone(4));
  await expect(note('Fora: Cinzento')).toBeVisible();
  await drag(page, chip(page, 'Rosa'), zone(5));
  await drag(page, chip(page, 'Amarelo'), zone(5));
  await expect(note('Dentro: Rosa')).toBeVisible();
  // Ao descobrir o sítio, a cor sai de Dentro.
  await drag(page, note('Dentro: Rosa'), zone(2));
  await expect(note('Dentro: Rosa')).toBeHidden();
  await expect(note('Certa no buraco 3: Rosa')).toBeVisible();

  // Sem arrastar: toca-se na zona e depois na cor.
  await note('Certa no buraco 1').click();
  await chip(page, 'Azul').click();
  await expect(note('Certa no buraco 1: Azul')).toBeVisible();
  // Uma posição certa só leva uma cor: o toque seguinte já é para a jogada.
  await expect(note('Certa no buraco 1')).toHaveAttribute('aria-pressed', 'false');
  await chip(page, 'Verde').click();
  await expect(slot(page, 1)).toHaveAccessibleName('Buraco 1: Verde');
  await slot(page, 1).click();
  await note('Dentro').click();
  await chip(page, 'Laranja').click();
  await note('Dentro').click();
  await expect(note('Dentro: Laranja')).toBeVisible();

  // Da nota para a jogada vai uma cópia.
  await drag(page, note('Certa no buraco 1: Azul'), slot(page, 1));
  await expect(slot(page, 1)).toHaveAccessibleName('Buraco 1: Azul');
  await expect(note('Certa no buraco 1: Azul')).toBeVisible();
  await shot(page, '16-notas');

  // Com as notas fechadas, as certezas ficam à vista e ainda se podem usar.
  await toggle.click();
  await expect(note('Fora: Cinzento')).toBeHidden();
  await expect(note('Dentro: Amarelo')).toBeVisible();
  await drag(page, note('Certa no buraco 3: Rosa'), slot(page, 3));
  await expect(page.locator('.board li').nth(1).getByRole('img')).toHaveAccessibleName('Azul, vazio, Rosa, vazio');
  await shot(page, '24-certezas');

  await page.reload();
  await expect(note('Certa no buraco 1: Azul')).toBeVisible();
  await toggle.click();
  await note('Fora: Cinzento').click();
  await expect(note('Fora: Cinzento')).toBeHidden();
  await page.getByRole('button', { name: 'Limpar' }).click();
  await expect(page.locator('.note')).toHaveCount(0);
});
