import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
test.skip(process.env.AVA_TEST_HOSTED!=='true','Explicit hosted verification only.');
test.use({trace:'off'});
test('hosted native selection and focused requester strands',async({browser})=>{
 const password=(await readFile('output/deployment/access.txt','utf8')).match(/^Password: (.+)$/m)![1];
 const context=await browser.newContext({httpCredentials:{username:'delta',password}});const page=await context.newPage();await page.goto('https://ava-delta-network.vercel.app');
 const input=page.getByLabel('Who are you looking for?');await input.fill('Senior designer');await input.press('Home');await input.press('Shift+ArrowRight');await input.press('Shift+ArrowRight');expect(await input.evaluate((e:HTMLInputElement)=>e.selectionEnd!-e.selectionStart!)).toBe(2);
 expect(await input.evaluate(e=>getComputedStyle(e,'::selection').backgroundColor)).toBe('rgb(244, 240, 232)');await page.keyboard.type('Ju');await expect(input).toHaveValue('Junior designer');
 await expect(page.locator('.network-strand:visible')).toHaveCount(4);await page.getByLabel('Searching as').selectOption('jonas');await expect(page.locator('.network-strand:visible')).toHaveCount(1);await context.close();
});
