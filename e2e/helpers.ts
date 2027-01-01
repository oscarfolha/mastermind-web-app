import { devices, expect, test, type Browser, type Page } from '@playwright/test';
import { COLORS, isValidCode, score, type Color, type Mode } from '../shared/game.js';
import { MESSAGES } from '../src/i18n.js';

/** Guarda um print em screenshots/<projeto>/, que o CI publica no pull request. */
export async function shot(page: Page, name: string) {
  await page.screenshot({
    path: `screenshots/${test.info().project.name}/${name}.png`,
    animations: 'disabled',
  });
}

/** O adversário joga sempre no outro tipo de aparelho: telemóvel contra computador. */
export async function opponent(browser: Browser): Promise<Page> {
  const isPhone = test.info().project.name !== 'computador';
  const context = await browser.newContext({
    ...(isPhone ? devices['Desktop Chrome'] : devices['Pixel 7']),
    baseURL: test.info().project.use.baseURL, locale: 'pt-PT', colorScheme: 'dark',
  });
  return context.newPage();
}

export async function createRoom(page: Page, name: string): Promise<string> {
  await page.goto('/');
  await page.getByLabel('O teu nome').fill(name);
  await page.getByRole('button', { name: 'Criar sala' }).click();
  return page.getByTestId('room-code').innerText();
}

export async function joinByLink(page: Page, code: string, name: string) {
  await page.goto(`/?sala=${code}`);
  await page.getByLabel('O teu nome').fill(name);
  await page.getByRole('button', { name: 'Entrar na sala' }).click();
  await expect(page.getByTestId('room-code')).toHaveText(code);
}

export const chip = (page: Page, color: string) => page.locator('.palette').getByRole('button', { name: color });
export const slot = (page: Page, n: number) => page.getByRole('button', { name: new RegExp(`^Buraco ${n}:`) });

async function center(locator: ReturnType<Page['locator']>) {
  const box = (await locator.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/**
 * Arrasta com um dedo a sério no Android. No iPhone usa o rato, porque o Playwright não simula
 * o arrastar com o dedo no WebKit: testa o motor, mas não o gesto.
 */
export async function drag(page: Page, from: ReturnType<Page['locator']>, to: ReturnType<Page['locator']> | { x: number; y: number }) {
  await expect(from).toBeEnabled();
  await from.scrollIntoViewIfNeeded();
  const a = await center(from);
  const b = 'x' in to ? to : await center(to);
  const steps = Array.from({ length: 6 }, (_, i) => ({ x: a.x + ((b.x - a.x) * (i + 1)) / 6, y: a.y + ((b.y - a.y) * (i + 1)) / 6 }));
  const isAndroid = await page.evaluate(() => navigator.userAgent.includes('Android'));
  if (isAndroid) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
    for (const p of steps) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
  } else {
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    for (const p of steps) await page.mouse.move(p.x, p.y);
    await page.mouse.up();
  }
}

export async function dragCode(page: Page, colors: string[]) {
  for (const [i, color] of colors.entries()) {
    await drag(page, chip(page, color), slot(page, i + 1));
    await expect(slot(page, i + 1)).toHaveAccessibleName(`Buraco ${i + 1}: ${color}`);
  }
}

export async function play(page: Page, colors: string[]) {
  await dragCode(page, colors);
  await page.getByRole('button', { name: 'Jogar', exact: true }).click();
}

const ALL_CODES = COLORS.flatMap((a) => COLORS.flatMap((b) => COLORS.flatMap((c) => COLORS.map((d): Color[] => [a, b, c, d]))));

/** Toca em quatro cores e joga. */
export async function tapGuess(page: Page, code: Color[]) {
  for (const color of code) await chip(page, MESSAGES.pt.colors[color]).click();
  await page.getByRole('button', { name: 'Jogar', exact: true }).click();
}

/** Descobre a chave só com as pistas do ecrã: cada jogada respeita todas as anteriores. Devolve quantas usou. */
export async function solve(page: Page, mode: Mode, afterGuess?: (n: number) => Promise<void>): Promise<number> {
  let candidates = ALL_CODES.filter((c) => isValidCode(c, mode));
  for (let n = 1; n <= 12; n++) {
    await expect(page.getByText(`Tentativa ${n} de 12`)).toBeVisible();
    const code = candidates[Math.floor(candidates.length / 2)]!;
    await tapGuess(page, code);
    const row = page.locator('.board li').nth(n - 1);
    const read = async (label: string) => Number(await row.getByRole('img', { name: label }).innerText());
    const clues = { colors: await read('Cores certas'), positions: await read('Posições certas') };
    if (clues.positions === 4) return n;
    candidates = candidates.filter((c) => {
      const s = score(c, code);
      return s.colors === clues.colors && s.positions === clues.positions;
    });
    await afterGuess?.(n);
  }
  throw new Error('chave por descobrir');
}
