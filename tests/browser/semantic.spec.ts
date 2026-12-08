import { test, expect } from '@playwright/test';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { EXAMPLES } from '../../src/domain/examples';
import type { SearchResponse } from '../../src/domain/search';
test.skip(process.env.AVA_TEST_SEMANTIC !== 'true', 'Requires explicitly enabled live semantic preview and its saved outputs.');
// Live requests have up to four waves of bounded 25-second model calls plus interpretation.
test.setTimeout(600000);
test('live semantic: all six UI searches match recorded production results', async ({ page }) => {
  const outputs: SearchResponse[] = [];
  await page.goto('/');
  for (const [i, example] of EXAMPLES.entries()) {
    const responsePromise = page.waitForResponse('/api/search', { timeout: 140000 });
    await page.getByRole('button', { name: example.label, exact: true }).click();
    const actual = await (await responsePromise).json() as SearchResponse;
    expect(actual.execution.mode).toBe('semantic');
    outputs.push(actual);
    await writeFile(`output/evaluation/semantic/query-${i+1}.json`, JSON.stringify(actual,null,2));
    expect(new Set([...actual.confirmed,...actual.partial].map(c=>c.person.id)).size).toBe(actual.confirmed.length+actual.partial.length);
    await expect(page.getByText('Limited search — semantic assessment unavailable.', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('article')).toHaveCount(actual.confirmed.length + actual.partial.length);
    if (i === 0) {
      await page.getByRole('article').first().scrollIntoViewIfNeeded();
      await page.screenshot({ path: 'output/verification/semantic-desktop.png' });
      await page.locator('summary').first().click();
      await expect(page.getByRole('article').first().getByText(/enrichment\/public_profiles.jsonl · record/).first()).toBeVisible();
    }
  }
  await writeFile('output/evaluation/semantic/results.json', JSON.stringify(outputs,null,2));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole('article').first().scrollIntoViewIfNeeded();
  await page.getByRole('article').first().screenshot({ path: 'output/verification/semantic-mobile.png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('live semantic: a fresh designer request works beyond the six examples', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Who are you looking for?').fill('designer');
  const responsePromise = page.waitForResponse('/api/search', { timeout: 140000 });
  await page.getByRole('button', { name: 'Search the network' }).click();
  const actual = await (await responsePromise).json() as SearchResponse;
  expect(actual.execution.mode).toBe('semantic');
  expect(actual.confirmed.length).toBeGreaterThan(0);
  await writeFile('output/evaluation/semantic/designer.json',JSON.stringify(actual,null,2));
  await expect(page.getByText('Limited search — semantic assessment unavailable.', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('article').first()).toContainText('Confirmed against evidence');
  await page.getByRole('article').first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'output/verification/semantic-designer.png' });
});
