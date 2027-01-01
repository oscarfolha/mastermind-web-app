import { expect, test } from '@playwright/test';
import { chip, createRoom, joinByLink, opponent, shot, slot } from './helpers.js';

test('página de regras nas quatro línguas', async ({ page }) => {
  await page.goto('/#regras');
  for (const [lang, title] of [['pt', 'Como se joga'], ['en', 'How to play'], ['es', 'Cómo se juega'], ['fr', 'Comment jouer']] as const) {
    await page.locator('.top select').selectOption(lang);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await shot(page, `06-regras-${lang}`);
  }
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Comment jouer');
});

test('modo claro, guardado entre visitas', async ({ page, browser }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Mudar para modo claro' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await shot(page, '07-claro-entrada');

  const code = await createRoom(page, 'Ana');
  await joinByLink(await opponent(browser), code, 'Rui');
  await page.getByRole('button', { name: 'Começar jogo' }).click();
  await chip(page, 'Laranja').click();
  // Ver as regras a meio não perde a chave.
  await page.locator('.top').getByRole('link', { name: 'Como se joga' }).click();
  await page.getByRole('button', { name: '← Voltar' }).click();
  await expect(slot(page, 1)).toHaveAccessibleName('Buraco 1: Laranja');
  await shot(page, '08-claro-jogo');
});

test('cabe num ecrã pequeno do Chrome, com as barras à vista', async ({ page, browser }) => {
  test.skip(test.info().project.name === 'computador');
  await page.setViewportSize({ width: 360, height: 640 });
  const code = await createRoom(page, 'Ana');
  await joinByLink(await opponent(browser), code, 'Rui');
  await page.getByRole('button', { name: 'Começar jogo' }).click();
  await expect(chip(page, 'Amarelo')).toBeInViewport({ ratio: 1 });
  await expect(slot(page, 4)).toBeInViewport({ ratio: 1 });
  await shot(page, '09-ecra-pequeno');
});
