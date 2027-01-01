import { expect, test } from '@playwright/test';
import { shot, solve } from './helpers.js';

test('sozinho: resolver a chave só com as pistas, recarregar e jogar outra vez', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Jogar sozinho' }).click();
  await page.getByRole('radio', { name: 'Nunca repete' }).click();
  await expect(page.getByRole('radio', { name: 'Nunca repete' })).toBeChecked();
  await page.getByRole('button', { name: 'Começar jogo' }).click();
  await solve(page, 'unicas', async (n) => {
    if (n === 1) await page.reload();
    if (n === 2) await shot(page, '10-sozinho');
  });
  await expect(page.getByText('Descobriste a chave!')).toBeVisible();
  await expect(page.locator('.confetti')).toBeVisible();
  await expect(page.getByText('Ganhaste 1 de 1')).toBeVisible();
  await page.getByRole('button', { name: 'Jogar outra vez' }).click();
  await expect(page.getByText('Tentativa 1 de 12')).toBeVisible();

  page.on('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Terminar' }).click();
  await expect(page.getByRole('button', { name: 'Criar sala' })).toBeVisible();
});

test('desafio do dia: joga-se uma vez e partilha-se sem mostrar as cores', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.share = (data) => {
      document.documentElement.dataset.shared = data?.text;
      return Promise.resolve();
    };
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Desafio do dia' }).click();
  const tries = await solve(page, 'pares');
  await expect(page.getByText('Descobriste a chave!')).toBeVisible();
  await page.getByRole('button', { name: 'Partilhar resultado' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-shared', new RegExp(`^Mastermind · Desafio do dia #\\d+ ${tries}/12\\n(⚪\\d 🔴\\d\\n?){${tries}}$`));
  await shot(page, '11-desafio');

  // Voltar ao desafio no mesmo dia mostra o resultado, não um jogo novo.
  await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('button', { name: 'Desafio do dia' }).click();
  await expect(page.getByText('Descobriste a chave!')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Jogar outra vez' })).toBeHidden();
});

test('o som pode ser desligado e fica assim', async ({ page }) => {
  await page.goto('/');
  const sound = page.getByRole('button', { name: 'Som e vibração' });
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await sound.click();
  await page.reload();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
});
