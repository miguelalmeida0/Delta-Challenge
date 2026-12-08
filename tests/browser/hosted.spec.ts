import {test,expect} from '@playwright/test';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
test.skip(process.env.AVA_TEST_HOSTED!=='true','Explicit hosted verification only.');
test.setTimeout(290000);
test.use({trace:'off'});
test('hosted password-protected browser, requester strands and real designer search',async({browser})=>{
 const password=(await readFile('output/deployment/access.txt','utf8')).match(/^Password: (.+)$/m)![1];
 const context=await browser.newContext({httpCredentials:{username:'delta',password},viewport:{width:1440,height:1000}});
 const page=await context.newPage();const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('https://ava-delta-network.vercel.app');await expect(page.getByRole('heading',{level:1})).toContainText('603');
 await expect(page.locator('.network-strand:visible')).toHaveCount(4);await page.getByLabel('Searching as').selectOption('jonas');await expect(page.locator('.network-strand:visible')).toHaveCount(1);
 await page.getByLabel('Who are you looking for?').fill('designer');const pending=page.waitForResponse('**/api/search',{timeout:270000});await page.getByRole('button',{name:'Search the network'}).click();const response=await pending;expect(response.status()).toBe(200);const data=await response.json();await mkdir('output/verification/hosted',{recursive:true});await writeFile('output/verification/hosted/designer-attempt.json',JSON.stringify(data,null,2));expect(data.execution.mode).toBe('semantic');expect(data.confirmed.length).toBeGreaterThan(0);
 await expect(page.getByText('Limited search — semantic assessment unavailable.',{exact:true})).toHaveCount(0);await page.getByRole('article').first().scrollIntoViewIfNeeded();
 await mkdir('output/verification/hosted',{recursive:true});await page.screenshot({path:'output/verification/hosted/desktop.png'});await writeFile('output/verification/hosted/designer.json',JSON.stringify(data,null,2));
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.getByRole('article').first().screenshot({path:'output/verification/hosted/mobile.png'});expect(errors).toEqual([]);await context.close();
});
