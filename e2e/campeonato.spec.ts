import { expect, test } from '@playwright/test';
import { createRoom, joinByLink, opponent, shot, solve } from './helpers.js';

test('mesma chave: todos acabam, o tempo desempata, e há campeão à melhor de 3', async ({ page, browser }) => {
  test.setTimeout(90_000);
  const code = await createRoom(page, 'Ana');
  const rui = await opponent(browser);
  await joinByLink(rui, code, 'Rui');
  await page.getByRole('radio', { name: 'Mesma chave' }).click();
  await page.getByRole('radio', { name: 'Melhor de 3' }).click();
  // Cada opção explica-se a si própria, também a quem não a pode mudar.
  await expect(rui.getByText('Todos jogam até ao fim.')).toBeVisible();
  await expect(rui.getByText('É campeão quem chegar primeiro a 2 pontos.')).toBeVisible();
  await page.evaluate(() => scrollTo(0, 0));
  await shot(page, '18-mesma-chave');
  await page.getByRole('button', { name: 'Começar jogo' }).click();

  // `solve` joga sempre da mesma maneira: as tentativas são iguais e só o tempo os separa.
  await expect(rui.getByRole('timer', { name: 'Tempo gasto' })).toBeVisible();
  const tries = await solve(page, 'pares');
  await expect(page.getByText(`Descobriste à ${tries}.ª tentativa`)).toBeVisible();
  await expect(rui.locator('.rivals li')).toContainText(`${tries}/12`);
  await rui.waitForTimeout(1500);
  expect(await solve(rui, 'pares')).toBe(tries);
  await expect(page.getByText('Ganhaste a ronda!')).toBeVisible();
  await expect(rui.getByText('Ronda para Ana')).toBeVisible();
  await expect(rui.locator('.round')).toContainText('decidiu o tempo');

  await page.getByText('Rever o jogo').click();
  await expect(page.locator('.review li')).toHaveCount(tries);
  await expect(page.locator('.review li').last()).toContainText('sobra 1');
  await expect(page.locator('.review [data-best]')).toHaveCount(1);
  await page.locator('.review').scrollIntoViewIfNeeded();
  await shot(page, '19-rever');

  // O jogo fica fixo na sala; as outras regras ainda se podem mudar.
  await page.getByText('Mudar regras').click();
  await expect(page.getByRole('radio', { name: 'Nunca repete' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Corrida' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Nova chave' }).click();
  await expect(rui.getByText('Tentativa 1 de 12')).toBeVisible();
  await solve(page, 'pares');
  await rui.waitForTimeout(1500);
  await solve(rui, 'pares');
  await expect(page.getByText('Ganhaste o campeonato!')).toBeVisible();
  await expect(rui.getByText('Ana ganhou o campeonato')).toBeVisible();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await shot(page, '20-campeao');

  await page.getByRole('tab', { name: 'Classificação 2-0' }).click();
  await expect(page.getByRole('row', { name: 'Campeonatos 1 0' })).toBeVisible();
  await expect(page.getByRole('row', { name: 'Chaves descobertas 2/2 2/2' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await shot(page, '21-estatisticas');

  await rui.getByRole('button', { name: 'Novo campeonato' }).click();
  await expect(page.getByRole('tab', { name: 'Classificação 0-0' })).toBeVisible();
});
