import { test, expect } from '@playwright/test';
import { readFile, mkdir } from 'node:fs/promises';
import type { SearchResponse } from '../../src/domain/search';
import { EXAMPLES } from '../../src/domain/examples';
test.beforeAll(async () => { await mkdir('output/verification', { recursive: true }); });
test('desktop keyboard search and evidence disclosure', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.screenshot({ path: 'output/verification/desktop-initial.png', fullPage: true, caret: 'initial' });
  await page.keyboard.press('Tab'); await expect(page.getByRole('link', { name: 'Ava home' })).toBeFocused();
  await page.keyboard.press('Tab'); await expect(page.getByLabel('Searching as')).toBeFocused();
  await page.keyboard.press('Tab'); await expect(page.getByLabel('Who are you looking for?')).toBeFocused();
  await page.keyboard.insertText(EXAMPLES[0].query);
  await page.keyboard.press('Tab'); await expect(page.getByRole('button', { name: 'Search the network' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Limited search — semantic assessment unavailable.', { exact: true })).toBeVisible();
  await expect(page.getByRole('article').first()).toContainText('Katrin Vogelsang');
  const summary = page.locator('summary').first();
  for (let i = 0; i < 12 && !(await summary.evaluate(el => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(summary).toBeFocused(); await page.keyboard.press('Enter');
  await expect(page.getByRole('article').first().getByText(/enrichment\/public_profiles.jsonl · record/).first()).toBeVisible();
  await page.screenshot({ path: 'output/verification/desktop-evidence.png', fullPage: true });
  await summary.press('Enter'); await page.getByRole('article').first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'output/verification/desktop-results.png' });
  expect(errors).toEqual([]);
});
test('all six browser searches agree with evaluator and have no duplicate IDs', async ({ page }) => {
  const outputs: SearchResponse[] = JSON.parse(await readFile('output/evaluation/results.json', 'utf8'));
  await page.goto('/');
  for (const [i, example] of EXAMPLES.entries()) {
    const responsePromise = page.waitForResponse('/api/search');
    await page.getByRole('button', { name: example.label, exact: true }).click();
    const actual = await (await responsePromise).json() as SearchResponse;
    const ids = [...actual.confirmed, ...actual.partial].map(c => c.person.id);
    expect(ids).toEqual([...outputs[i].confirmed, ...outputs[i].partial].map(c => c.person.id));
    expect(new Set(ids).size).toBe(ids.length);
    await expect(page.getByRole('article')).toHaveCount(ids.length);
    await expect(page.getByRole('article').first()).toContainText(actual.partial[0].person.name);
  }
});
test('mobile layout, direct requester route and expandable evidence', async ({ page }) => {
  const errors: string[] = []; page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.setViewportSize({ width: 375, height: 812 }); await page.goto('/');
  await page.screenshot({ path: 'output/verification/mobile-initial.png', fullPage: true, caret: 'initial' });
  await page.getByLabel('Searching as').selectOption('tom');
  await page.getByRole('button', { name: 'Fractional finance', exact: true }).click();
  await expect(page.getByRole('article').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('article').first().scrollIntoViewIfNeeded();
  await page.getByRole('article').first().screenshot({ path: 'output/verification/mobile-first-result.png' });
  await page.screenshot({ path: 'output/verification/mobile-results.png', fullPage: true });
  await page.locator('summary').first().click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'output/verification/mobile-evidence.png', fullPage: true });
  await page.setViewportSize({ width: 320, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
test('empty results and recoverable request failure preserve input', async ({ page }) => {
  await page.goto('/'); await page.getByLabel('Who are you looking for?').fill('Quantum archaeologists from Neptune');
  await page.getByRole('button', { name: 'Search the network' }).click();
  await expect(page.getByText('No matching evidence found.')).toBeVisible();
  await page.route('**/api/search', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Temporary test outage. Please retry.' }) }));
  await page.getByRole('button', { name: 'Berlin angels', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Temporary test outage');
  await expect(page.getByLabel('Who are you looking for?')).toHaveValue(EXAMPLES[0].query);
  await page.screenshot({ path: 'output/verification/request-failure.png' });
  await page.unroute('**/api/search'); await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByRole('article').first()).toContainText('Katrin Vogelsang');
});
test('an earlier slow response cannot replace a newer search', async ({ page }) => {
  // Simulate a transport that ignores cancellation, so sequence protection is exercised.
  await page.addInitScript(() => {
    const original = window.fetch.bind(window);
    window.fetch = (input, init) => original(input, { ...init, signal: undefined });
  });
  await page.goto('/');
  let release!: () => void;
  let finishOld!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  const oldFinished = new Promise<void>(resolve => { finishOld = resolve; });
  await page.route('**/api/search', async route => {
    const response = await route.fetch();
    if (route.request().postDataJSON().query === EXAMPLES[0].query) await held;
    await route.fulfill({ response }).catch(() => undefined);
    if (route.request().postDataJSON().query === EXAMPLES[0].query) finishOld();
  });
  await page.getByRole('button', { name: 'Berlin angels', exact: true }).click();
  await page.getByRole('button', { name: 'Fractional finance', exact: true }).click();
  await expect(page.getByRole('article').first()).toContainText('Anja Riedel');
  release();
  await oldFinished;
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await expect(page.getByRole('heading', { name: EXAMPLES[5].query, exact: true })).toBeVisible();
  await expect(page.getByRole('article').first()).toContainText('Anja Riedel');
});
test('API validates malformed, oversized and invalid member/date input', async ({ request }) => {
  const valid = { query: 'Python', requesterId: 'lerato', referenceDate: '2026-12-08' };
  for (const body of [{ ...valid, requesterId: 'stranger' }, { ...valid, referenceDate: '2027-01-01' }, { ...valid, query: '  ' }]) {
    expect((await request.post('/api/search', { data: body })).status()).toBe(400);
  }
  expect((await request.post('/api/search', { data: 'invalid-json', headers: { 'Content-Type': 'application/json' } })).status()).toBe(400);
  expect((await request.post('/api/search', { data: 'x'.repeat(5000), headers: { 'Content-Type': 'application/json' } })).status()).toBe(413);
});
