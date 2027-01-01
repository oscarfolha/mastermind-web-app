import { expect, test } from '@playwright/test';
import { createRoom, joinByLink, opponent, shot, solve } from './helpers.js';

test('reações chegam ao outro, e o histórico sobrevive à sala e muda de aparelho', async ({ page, browser }) => {
  test.setTimeout(90_000);
  const code = await createRoom(page, 'Ana');
  const rui = await opponent(browser);
  await joinByLink(rui, code, 'Rui');
  await page.getByRole('radio', { name: 'Corrida' }).click();
  await page.getByRole('button', { name: 'Começar jogo' }).click();

  await expect(rui.getByText('Tentativa 1 de 12')).toBeVisible();
  await rui.getByRole('button', { name: 'Reagir' }).click();
  await rui.getByRole('button', { name: 'Fogo' }).click();
  await expect(page.locator('.bubbles')).toContainText('🔥Rui');
  // Aparece no topo, sem tapar o jogo.
  const bottom = (box: { y: number; height: number } | null) => box!.y + box!.height;
  expect(bottom(await page.locator('.bubbles p').boundingBox())).toBeLessThanOrEqual((await page.locator('.board').boundingBox())!.y);
  await page.getByRole('button', { name: 'Reagir' }).click();
  await shot(page, '22-reacoes');
  await page.getByRole('button', { name: 'Palmas' }).click();
  await expect(page.getByRole('button', { name: 'Palmas' })).toBeHidden();
  await expect(rui.locator('.bubbles')).toContainText('👏Ana');
  await expect(page.locator('.bubbles p')).toHaveCount(0);

  await solve(page, 'pares');
  await expect(page.getByText('Ganhaste a corrida!')).toBeVisible();
  await page.getByRole('tab', { name: 'Classificação 1-0' }).click();
  await expect(page.getByText('Desde sempre: Ana 1-0 Rui')).toBeVisible();

  for (const p of [page, rui]) {
    p.on('dialog', (d) => void d.accept());
    await p.getByRole('button', { name: 'Sair da sala' }).click();
  }
  await page.getByRole('link', { name: 'O meu histórico' }).click();
  await expect(page.locator('.versus li')).toContainText('Rui1-0');
  await expect(page.locator('.versus li')).toContainText('estás a ganhar');
  await page.getByRole('button', { name: 'Mostrar código' }).click();
  const key = await page.getByTestId('key').innerText();
  expect(key).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);

  // Um código errado não estraga o que já lá está; o certo traz o histórico da Ana.
  await rui.getByRole('link', { name: 'O meu histórico' }).click();
  await expect(rui.locator('.versus li')).toContainText('Ana0-1');
  const input = rui.getByLabel('Já tens um código?');
  await input.fill('AAAA-AAAA-AAAA');
  await rui.getByRole('button', { name: 'Usar este código' }).click();
  await expect(rui.getByRole('alert')).toContainText('Não há nenhum histórico');
  await input.fill(key.toLowerCase());
  await rui.getByRole('button', { name: 'Usar este código' }).click();
  await expect(rui.locator('.versus li')).toContainText('Rui1-0');

  await rui.getByRole('button', { name: 'Apagar o meu histórico' }).click();
  await expect(rui.getByText('Ainda nada.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Ainda nada.')).toBeVisible();
});

test('desafio do dia: a série e o calendário', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Desafio do dia' }).click();
  const tries = await solve(page, 'pares');
  await expect(page.getByText('Série: 1 dia')).toBeVisible();
  await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('link', { name: 'O meu histórico 🔥 1 dia' }).click();
  await expect(page.getByText('Melhor série: 1 dia')).toBeVisible();
  await expect(page.locator('.calendar [data-today]')).toHaveAccessibleName(new RegExp(`descobriste em ${tries}$`));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await shot(page, '23-historico');
});

test('instalar: o manifesto e os ícones existem, e o botão chama o browser', async ({ page, request }) => {
  const response = await request.get('/manifest.webmanifest');
  expect(response.headers()['content-type']).toContain('application/manifest+json');
  const { icons } = (await response.json()) as { icons: { src: string }[] };
  for (const src of [...icons.map((i) => i.src), '/apple-touch-icon.png']) {
    expect((await request.get(src)).headers()['content-type'], src).toMatch(/^image\//);
  }
  await page.goto('/');
  await page.evaluate(() => {
    const event = Object.assign(new Event('beforeinstallprompt'), {
      prompt: () => {
        document.documentElement.dataset.prompted = 'sim';
        return Promise.resolve();
      },
    });
    window.dispatchEvent(event);
  });
  await page.getByRole('button', { name: 'Instalar no telemóvel' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-prompted', 'sim');
});
