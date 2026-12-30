import { test, expect } from '@playwright/test';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Pool } from 'pg';

const path = '/invitation/awan-dan-embun';
test.use({reducedMotion:'reduce', viewport:{width:390,height:844}});

test('Undangan terbit, metadata netral, draft dan arsip tertutup', async ({page,request,baseURL}) => {
  const response = await page.goto(path+'?to=Sapa+Tamu');
  expect(response?.status()).toBe(200);
  expect(response?.headers()['cache-control']).toContain('no-store');
  expect(response?.headers()['referrer-policy']).toBe('no-referrer');
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content',baseURL+path);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content',/photo-1.jpg$/);
  await expect(page.getByText('Sapa Tamu')).toBeVisible();
  await page.getByText('Buka Undangan').click();
  await expect(page.getByText('Semoga berbahagia!')).toBeVisible();
  await expect(page.getByText('Pesan uji')).toHaveCount(0);
  await expect(page.getByText(/Gunakan tautan pribadi/)).toBeVisible();
  await expect(page.getByRole('button',{name:'Konfirmasi kehadiran'})).toHaveCount(0);
  const attempt = await request.post(path+'?/rsvp',{headers:{origin:baseURL!,accept:'application/json','x-sveltekit-action':'true'},form:{attending:'yes',count:'1',requestId:randomUUID()}});
  expect(await attempt.json()).toMatchObject({type:'failure',status:403});
  for (const slug of ['langit-dan-mentari','contoh-arsip','tidak-ada']) {
    const res = await request.get('/invitation/'+slug);
    expect(res.status()).toBe(404);
    expect(await res.text()).not.toContain('Langit dan Mentari');
  }
});

test('Tautan pribadi, perubahan RSVP, moderasi dan pencabutan',async({page,baseURL})=>{
  const connectionString = process.env.TEST_DATABASE_URL;
  const url = URL.parse(connectionString ?? '');
  if (!url || !['localhost','127.0.0.1'].includes(url.hostname) || url.search ||
    url.pathname !== '/wedding_test') throw Error('Gunakan database uji lokal.');
  const pool = new Pool({connectionString,max:1});
  const token = randomBytes(32).toString('base64url');
  const id = randomUUID();
  const body = 'Selamat menikah ' + randomUUID();
  try {
    await pool.query(`INSERT INTO guests(id,invitation_id,display_name,max_attendees,token_hash)
      SELECT $1,id,'Tamu Khusus',2,$2 FROM invitations WHERE slug='awan-dan-embun'`,
      [id,createHash('sha256').update(token).digest('hex')]);
    await page.goto(path+'?guest='+token+'&to=Nama+Palsu');
    expect(page.url() === baseURL+path).toBe(true);
    expect((await page.content()).includes(token)).toBe(false);
    await expect(page.getByText('Tamu Khusus')).toBeVisible();
    await page.getByText('Buka Undangan').click();
    const form = page.getByRole('region',{name:'RSVP'});
    await form.getByRole('spinbutton').fill('2');
    const submit = form.getByRole('button',{name:'Konfirmasi kehadiran'});
    await submit.click();
    await expect(form.getByRole('status')).toContainText('tersimpan');
    const rows = async()=> (await pool.query('SELECT attendee_count FROM rsvps WHERE guest_id=$1',[id])).rows;
    expect(await rows()).toEqual([{attendee_count:2}]);
    await form.getByRole('combobox').selectOption('no');
    await submit.click();
    await expect(form.getByRole('status')).toContainText('tersimpan');
    expect(await rows()).toEqual([{attendee_count:0}]);
    const wishes = page.getByRole('region',{name:'Ucapan dan doa'});
    await wishes.getByLabel('Nama',{exact:true}).fill('Tamu Khusus');
    await wishes.locator('textarea').fill(body);
    await wishes.getByRole('button',{name:'Kirim ucapan'}).click();
    await expect(wishes.getByRole('status')).toContainText('menunggu persetujuan');
    expect((await pool.query('SELECT status FROM wishes WHERE body=$1',[body])).rows).toEqual([{status:'pending'}]);
    await pool.query('UPDATE guests SET revoked_at=now() WHERE id=$1',[id]);
    await submit.click();
    await expect(form.getByRole('status')).toContainText('tautan tamu');
    await page.reload();
    expect((await page.content()).includes(body)).toBe(false);
    await expect(page.getByText('Tamu Khusus')).toHaveCount(0);
  } finally {
    await pool.query('DELETE FROM wishes WHERE body=$1',[body]);
    await pool.query('DELETE FROM rsvp_requests WHERE guest_id=$1',[id]);
    await pool.query('DELETE FROM rsvps WHERE guest_id=$1',[id]);
    await pool.query('DELETE FROM guests WHERE id=$1',[id]);
    await pool.end();
  }
});
