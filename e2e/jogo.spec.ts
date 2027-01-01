import { expect, test } from '@playwright/test';
import { chip, createRoom, drag, dragCode, joinByLink, opponent, play, shot, slot } from './helpers.js';

const SECRET = ['Vermelho', 'Azul', 'Verde', 'Amarelo'];

test('1 contra 1: da sala à troca de papéis', async ({ page, browser }) => {
  await page.goto('/');
  await shot(page, '01-entrada');
  const code = await createRoom(page, 'Ana');
  expect(code).toMatch(/^\d{6}$/);
  const rui = await opponent(browser);
  await joinByLink(rui, code, 'Rui');
  await expect(page.getByText('Rui')).toBeVisible();
  await shot(page, '02-sala');

  await page.getByRole('button', { name: 'Começar jogo' }).click();
  await expect(rui.getByText('Ana está a escolher a chave…')).toBeVisible();
  await dragCode(page, SECRET);
  await shot(page, '03-escolher-chave');
  await page.getByRole('button', { name: 'Esconder chave' }).click();

  await play(rui, ['Vermelho', 'Verde', 'Branco', 'Rosa']);
  const first = page.locator('.board li').first();
  await expect(first.getByRole('img', { name: 'Cores certas: 2' })).toBeVisible();
  await expect(first.getByRole('img', { name: 'Posições certas: 1' })).toBeVisible();
  await expect(page.getByRole('img', { name: /^A tua chave: Vermelho, Azul/ })).toBeVisible();

  await play(rui, SECRET);
  await expect(rui.getByText('Descobriste a chave!')).toBeVisible();
  await expect(page.getByText('Descobriram a tua chave')).toBeVisible();
  // O ranking ordena por vitórias.
  await expect(page.locator('.ranking li').first()).toContainText('Rui');
  await expect(page.locator('.ranking li').first()).toContainText('1 vitória');
  await shot(page, '05-fim');

  // No jogo seguinte trocam.
  await page.getByRole('button', { name: 'Próximo jogo: escolhe Rui' }).click();
  await expect(rui.getByText('Escolhe a chave secreta')).toBeVisible();
  await dragCode(rui, ['Rosa', 'Rosa', 'Azul', 'Azul']);
  await rui.getByRole('button', { name: 'Esconder chave' }).click();
  await play(page, ['Rosa', 'Azul', 'Cinzento', 'Laranja']);
  await dragCode(page, ['Rosa', 'Rosa']);
  await expect(chip(page, 'Rosa')).toBeDisabled();
  await expect(page.getByText('Tentativa 2 de 12')).toBeVisible();
  await shot(page, '04-adivinhar');
});

test('arrastar: trocar buracos, tirar uma cor, e recarregar sem perder a jogada', async ({ page, browser }) => {
  const rui = await opponent(browser);
  const code = await createRoom(rui, 'Rui');
  await joinByLink(page, code, 'Ana');
  await rui.getByRole('button', { name: 'Começar jogo' }).click();
  await dragCode(rui, SECRET);
  await rui.getByRole('button', { name: 'Esconder chave' }).click();

  await dragCode(page, ['Azul', 'Rosa']);
  await drag(page, slot(page, 1), slot(page, 2));
  await expect(slot(page, 1)).toHaveAccessibleName('Buraco 1: Rosa');
  await expect(slot(page, 2)).toHaveAccessibleName('Buraco 2: Azul');
  await drag(page, slot(page, 1), { x: 8, y: 200 });
  await expect(slot(page, 1)).toHaveAccessibleName('Buraco 1: vazio');
  // Tocar também coloca, no primeiro buraco livre.
  await chip(page, 'Verde').click();
  await expect(slot(page, 1)).toHaveAccessibleName('Buraco 1: Verde');

  // O adversário vê a jogada a ser montada; só depois é seguro recarregar.
  await expect(rui.locator('.board li').first().getByRole('img')).toHaveAccessibleName('Verde, Azul, vazio, vazio');
  await page.reload();
  await expect(slot(page, 1)).toHaveAccessibleName('Buraco 1: Verde');
  await expect(slot(page, 2)).toHaveAccessibleName('Buraco 2: Azul');
});

test('modo sem repetidas', async ({ page, browser }) => {
  const code = await createRoom(page, 'Ana');
  const rui = await opponent(browser);
  await joinByLink(rui, code, 'Rui');
  await page.getByRole('radio', { name: 'Nunca repete' }).click();
  await expect(rui.getByRole('radio', { name: 'Nunca repete' })).toBeChecked();
  await page.getByRole('button', { name: 'Começar jogo' }).click();
  await drag(page, chip(page, 'Azul'), slot(page, 1));
  await expect(chip(page, 'Azul')).toBeDisabled();
});

test('três jogadores só jogam quando concordam', async ({ page, browser }) => {
  const code = await createRoom(page, 'Ana');
  const rui = await opponent(browser);
  const eva = await opponent(browser);
  await joinByLink(rui, code, 'Rui');
  await joinByLink(eva, code, 'Eva');
  await page.getByRole('button', { name: 'Começar jogo' }).click();
  await dragCode(page, SECRET);
  await page.getByRole('button', { name: 'Esconder chave' }).click();

  await dragCode(rui, ['Azul', 'Rosa', 'Verde', 'Branco']);
  await rui.getByRole('button', { name: 'Concordo (0/2)' }).click();
  await expect(rui.getByRole('button', { name: 'Concordo (1/2)' })).toBeDisabled();
  await eva.getByRole('button', { name: 'Concordo (1/2)' }).click();
  await expect(eva.getByText('Tentativa 2 de 12')).toBeVisible();
});

test('sair apaga o lugar; erros são claros', async ({ page }) => {
  const code = await createRoom(page, 'Ana');
  page.on('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Sair da sala' }).click();
  await expect(page.getByRole('button', { name: 'Criar sala' })).toBeVisible();
  await joinByLinkExpectingError(code);

  async function joinByLinkExpectingError(room: string) {
    await page.goto(`/?sala=${room}`);
    await page.getByRole('button', { name: 'Entrar na sala' }).click();
    await expect(page.getByRole('alert')).toHaveText('Essa sala não existe ou já foi apagada.');
  }
});
