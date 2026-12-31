import { test, expect } from '@playwright/test';

for (const [width,height] of [[360,800],[390,844],[430,932],[768,1024],[1440,900]] as const) {
  test('Art Sunda ' + width, async ({page}, info) => {
    const errors:string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', msg => { if (msg.type()==='error') errors.push(msg.text()) });
    page.on('request', r => { if (r.method() !== 'GET' || !r.url().startsWith('http://127.0.0.1:4178/')) errors.push(r.method()) });
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'reduce'});
    const response = await page.goto('/themes/art-sunda?to=Rani+dan+Dimas');
    expect(response?.headers()['cache-control']).toContain('no-store');
    expect(await response!.text()).toContain('Rani dan Dimas');
    const open = page.getByRole('button',{name:'Buka Undangan'});
    await expect(open).toBeEnabled();
    await page.evaluate(async()=>{await document.fonts.ready});
    await page.screenshot({path:info.outputPath('cover.jpg')});
    if (width === 390) await open.click(); else {
    await open.focus();
    await page.keyboard.press('Enter'); }
    await expect(open).toHaveCount(0);
    await expect(page.locator('video')).toHaveCount(0);
    await expect(page.getByLabel('Pembukaan').locator('h1')).toHaveCSS('opacity','1');
    await expect(page.getByRole('link',{name:/Save the Date/i})).toHaveAttribute('href',/^https:\/\/calendar.google.com/);
    await expect(page.locator('a[href*="google.com/maps"]')).toHaveCount(2);
    await page.getByRole('button',{name:'Buka foto 1',exact:true}).click();
    await page.getByRole('button',{name:'Foto berikutnya'}).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{}}}));
    await page.getByText('Salin nomor',{exact:true}).click();
    await expect(page.getByText('Nomor rekening disalin.')).toBeVisible();
    await page.getByText('Coba RSVP').click();
    await page.getByText('Coba ucapan').click();
    await expect(page.getByText(/Data tidak disimpan/)).toHaveCount(2);
    await page.locator('footer').scrollIntoViewIfNeeded();
    await page.evaluate(async()=>{await Promise.all(Array.from(document.images, img=>{img.loading='eager';return img.decode()}))});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({path:info.outputPath('inside.jpg'),fullPage:true});
    expect(errors).toEqual([]);
  });
}

test('Gerak pembukaan dan pemulihan sampul',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/themes/art-sunda?to=%3Cscript%3E');
  await expect(page.locator('strong')).toHaveText('Bapak/Ibu/Saudara/i');
  await page.getByText('Buka Undangan').click();
  for (const ms of [375,750,1125,1500]) {
    await page.waitForTimeout(375);
    await page.screenshot({path:info.outputPath('opening-'+ms+'.jpg')});
  }
  await expect(page.getByLabel('Sampul')).toHaveCount(0);
  const hero = page.getByLabel('Pembukaan');
  const video = hero.locator('video');
  await expect.poll(() => video.evaluate(v => (v as HTMLVideoElement).currentTime)).toBeGreaterThan(1);
  await expect(hero.locator('img')).toHaveCSS('opacity','0');
  for (const seconds of [3,6.5,8,9.5]) {
    await page.waitForFunction(t => (document.querySelector('video')?.currentTime ?? 0) >= t, seconds);
    await page.screenshot({path:info.outputPath('landscape-'+seconds+'.jpg')});
  }
  await expect(hero.locator('img')).toHaveCSS('opacity','1');
  await expect(hero.locator('h1')).toHaveText('Awan & Embun');
  await expect.poll(() => video.evaluate(v => (v as HTMLVideoElement).ended)).toBe(true);
  await page.getByLabel('Jeda tayangan foto').click();
  const groups = await page.locator('.track').evaluate(el=>[el.getBoundingClientRect().width,el.children[0]?.getBoundingClientRect().width]);
  expect(groups[0]).toBeCloseTo(2*Number(groups[1]), 1);
  await page.getByLabel('Jeda sorotan foto').click();
  await expect(page.getByLabel('Putar sorotan foto')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Buka Undangan')).toBeVisible();
});


test('Sentuh, nama panjang, foto gagal dan navigasi', async ({browser,baseURL})=>{
  const context = await browser.newContext({baseURL,hasTouch:true,viewport:{width:360,height:800}});
  const page = await context.newPage();
  await page.route('**/photo-1.jpg', route=>route.abort());
  await page.goto('/');
  await page.getByRole('link',{name:'Jelajahi katalog'}).tap();
  await page.getByRole('link',{name:'Buka pratinjau Art Sunda',exact:true}).first().tap();
  await expect(page.getByText('Buka Undangan')).toBeEnabled();
  await page.goto('/themes/art-sunda?to='+'A'.repeat(80));
  await expect(page.locator('strong')).toHaveText('A'.repeat(80));
  await expect(page.getByLabel('Sampul').locator('img')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
  await page.getByText('Buka Undangan').tap();
  await expect(page.getByLabel('Pembukaan')).toBeVisible();
  await page.goBack();
  await expect(page.getByText('Buka Undangan')).toBeEnabled();
  await context.close();
});
