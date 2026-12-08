import {test,expect} from '@playwright/test';
test('design handoff: responsive geometry, fonts, accessible member toggles and reduced motion',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const width of [320,360,390,500,768,900,1024,1150,1440,1700,1920,2200,2560,3440]){
  await page.setViewportSize({width,height:1000});await page.goto('/');await page.evaluate(()=>document.fonts.ready);
  await expect(page.locator('.network-strand')).toHaveCount(4);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const geometry=await page.evaluate(()=>{const hub=document.querySelector('.hub')!.getBoundingClientRect();return [...document.querySelectorAll('.mem')].map(e=>{const r=e.getBoundingClientRect();return {gap:hub.left-r.right,height:r.height};});});
  for(const g of geometry){expect(g.gap).toBeGreaterThanOrEqual(8);expect(g.height).toBeGreaterThanOrEqual(44);}
  expect(await page.evaluate(()=>document.fonts.check('500 16px Gabarito'))).toBe(true);
  if([360,768,1024,1440,1920,2560].includes(width))await page.screenshot({path:`output/verification/design-${width}.png`,fullPage:true,caret:'initial'});
 }
 const original=await page.locator('.hub .n').textContent();const jonas=page.getByRole('button',{name:/Jonas.*people/});await jonas.focus();await page.keyboard.press('Space');await expect(jonas).toHaveAttribute('aria-pressed','false');expect(Number(await page.locator('.hub .n').textContent())).toBeLessThan(Number(original));await page.keyboard.press('Enter');await expect(page.locator('.hub .n')).toHaveText(original!);
 expect(errors).toEqual([]);
});
test('member selection filters routes and recovers when restored',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Berlin angels',exact:true}).click();await expect(page.getByRole('article').first()).toBeVisible();const count=await page.getByRole('article').count();
 for(const button of await page.locator('.mem').all())await button.click();await expect(page.getByRole('article')).toHaveCount(0);await expect(page.locator('.hub .n')).toHaveText('0');
 for(const button of await page.locator('.mem').all())await button.click();await expect(page.getByRole('article')).toHaveCount(count);
});

test('requester focuses its strand after the initial four-network view',async({page})=>{await page.goto('/');await expect(page.locator('.network-strand:visible')).toHaveCount(4);await page.getByLabel('Searching as').selectOption('jonas');await expect(page.locator('.network-strand:visible')).toHaveCount(1);await expect(page.locator('.network-strand:visible')).toHaveAttribute('stroke','#6E7BFF');await page.getByLabel('Searching as').selectOption('tom');await expect(page.locator('.network-strand:visible')).toHaveCount(1);await expect(page.locator('.network-strand:visible')).toHaveAttribute('stroke','#FFC83D');});
test('search text supports visible native selection and replacement',async({page})=>{
 await page.goto('/');const input=page.getByLabel('Who are you looking for?');await input.fill('Senior designer in Berlin');await input.focus();await input.press('Home');await input.press('Shift+ArrowRight');await input.press('Shift+ArrowRight');
 expect(await input.evaluate((e:HTMLInputElement)=>e.selectionEnd!-e.selectionStart!)).toBe(2);
 const colors=await input.evaluate(e=>{const s=getComputedStyle(e,'::selection');return {background:s.backgroundColor,color:s.color};});expect(colors.background).toBe('rgb(244, 240, 232)');expect(colors.color).toBe('rgb(17, 16, 20)');
 await page.keyboard.type('Ju');await expect(input).toHaveValue('Junior designer in Berlin');await input.press('ControlOrMeta+A');expect(await input.evaluate((e:HTMLInputElement)=>e.selectionEnd!-e.selectionStart!)).toBe('Junior designer in Berlin'.length);
});
