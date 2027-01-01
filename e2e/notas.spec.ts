import { expect, test } from '@playwright/test';
import { chip, drag, shot, slot, tapGuess } from './helpers.js';

test('notas: guardar cores por buraco, excluir, usar na jogada e recarregar', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Jogar sozinho' }).click();
  await page.getByRole('button', { name: 'Começar jogo' }).click();
  await tapGuess(page, ['azul', 'azul', 'rosa', 'verde']);
  await expect(page.getByText('Tentativa 2 de 12')).toBeVisible();
  await page.getByRole('button', { name: 'Notas', exact: true }).click();

  const zone = (i: number) => page.locator(`.note-zone[data-zone="${i}"]`);
  const note = (name: string) => page.getByRole('button', { name, exact: true });
  await drag(page, chip(page, 'Azul'), zone(0));
  await drag(page, chip(page, 'Rosa'), zone(0));
  await drag(page, chip(page, 'Verde'), zone(2));
  await drag(page, chip(page, 'Cinzento'), zone(4));
  await expect(note('Notas do buraco 1: Azul')).toBeVisible();
  await expect(note('Fora: Cinzento')).toBeVisible();

  // Da nota para a jogada vai uma cópia; de coluna para coluna, muda de sítio.
  await drag(page, note('Notas do buraco 1: Azul'), slot(page, 1));
  await expect(slot(page, 1)).toHaveAccessibleName('Buraco 1: Azul');
  await drag(page, note('Notas do buraco 1: Azul'), zone(1));
  await expect(note('Notas do buraco 1: Azul')).toBeHidden();
  await expect(note('Notas do buraco 2: Azul')).toBeVisible();

  // Sem arrastar: escolhe-se a coluna e toca-se nas cores.
  await note('Notas do buraco 4').click();
  await chip(page, 'Laranja').click();
  await chip(page, 'Amarelo').click();
  await note('Notas do buraco 4').click();
  await expect(note('Notas do buraco 4: Laranja')).toBeVisible();
  await expect(slot(page, 2)).toHaveAccessibleName('Buraco 2: vazio');

  // Certezas: dentro da chave, e depois no sítio certo.
  await drag(page, chip(page, 'Rosa'), zone(5));
  await drag(page, chip(page, 'Amarelo'), zone(5));
  await expect(note('Dentro: Rosa')).toBeVisible();
  await drag(page, note('Dentro: Rosa'), zone(8));
  await expect(note('Dentro: Rosa')).toBeHidden();
  await expect(note('Certa no buraco 3: Rosa')).toBeVisible();
  await note('Certa no buraco 1').click();
  await chip(page, 'Azul').click();
  // Só leva uma cor: o toque seguinte já é para a jogada.
  await expect(note('Certa no buraco 1')).toHaveAttribute('aria-pressed', 'false');
  await expect(note('Certa no buraco 1: Azul')).toBeVisible();
  await shot(page, '16-notas');

  // Ficam à vista com as notas fechadas, e daí também vão para a jogada.
  await page.getByRole('button', { name: 'Notas', exact: true }).click();
  await expect(note('Notas do buraco 2: Azul')).toBeHidden();
  await expect(note('Dentro: Amarelo')).toBeVisible();
  await drag(page, note('Certa no buraco 3: Rosa'), slot(page, 3));
  await expect(slot(page, 3)).toHaveAccessibleName('Buraco 3: Rosa');
  await expect(note('Certa no buraco 3: Rosa')).toBeVisible();
  await shot(page, '24-certezas');
  await slot(page, 3).click();
  await page.getByRole('button', { name: 'Notas', exact: true }).click();

  await expect(page.locator('.board li').nth(1).getByRole('img')).toHaveAccessibleName('Azul, vazio, vazio, vazio');
  await page.reload();
  await expect(note('Notas do buraco 2: Azul')).toBeVisible();
  await expect(note('Certa no buraco 1: Azul')).toBeVisible();
  await note('Fora: Cinzento').click();
  await expect(note('Fora: Cinzento')).toBeHidden();
  await page.getByRole('button', { name: 'Limpar' }).click();
  await expect(page.locator('.note')).toHaveCount(0);
});
