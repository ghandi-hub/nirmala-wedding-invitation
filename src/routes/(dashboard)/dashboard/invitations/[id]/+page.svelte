<script lang="ts">
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const partners = $derived(data.partners ?? []);
	const events = $derived(data.events ?? []);
	const stories = $derived(data.stories ?? []);
	const gifts = $derived(data.gifts ?? []);
	const invitation = $derived(data.invitation);
	const themes = $derived(data.themes ?? []);
	const currentTheme = $derived(themes.find((t) => t.slug === invitation.themeSlug && t.version === invitation.themeVersion));
	const partnerOne = $derived(partners.find((p) => p.position === 1)?.displayName ?? '');
	const partnerTwo = $derived(partners.find((p) => p.position === 2)?.displayName ?? '');
	const unsupportedList = $derived(
		form && typeof form === 'object' && 'unsupported' in form && Array.isArray(form.unsupported)
			? (form.unsupported as string[])
			: []
	);
</script>

<a class="back" href="/dashboard/invitations">← Semua undangan</a>

<div class="heading">
	<div>
		<p class="eyebrow">EDITOR UNDANGAN</p>
		<h1>{invitation.title}</h1>
		<p>/{invitation.slug} · Revisi {invitation.revision}</p>
	</div>
	<span class={invitation.status === 'published' ? 'status published' : 'status'}>
		{invitation.status === 'published' ? 'Terbit' : 'Draft'}
	</span>
</div>

{#if form?.message}
	<p class="notice" role="status" aria-live="polite">{form.message}</p>
{/if}

<section class="grid">
	<!-- Main content edit -->
	<article>
		<h2>Konten utama</h2>
		<form method="POST" action="?/edit">
			<input type="hidden" name="revision" value={invitation.revision} />
			<label>Judul undangan<input name="title" value={invitation.title} required maxlength="160" /></label>
			<label>Pasangan 1<input name="partnerOne" value={partnerOne} required maxlength="80" /></label>
			<label>Pasangan 2<input name="partnerTwo" value={partnerTwo} required maxlength="80" /></label>
			<label>Teks penutup<textarea name="closingText" maxlength="2000">{invitation.closingText ?? ''}</textarea></label>
			<label class="check"><input type="checkbox" name="rsvpEnabled" checked={invitation.rsvpEnabled} /> RSVP aktif</label>
			<label class="check"><input type="checkbox" name="wishesEnabled" checked={invitation.wishesEnabled} /> Ucapan aktif</label>
			<button type="submit">Simpan</button>
		</form>
	</article>

	<!-- Partners detail -->
	<article>
		<h2>Pasangan</h2>
		{#each partners as partner (partner.id)}
			<p><b>{partner.position}.</b> {partner.displayName}{#if partner.fullName} — {partner.fullName}{/if}</p>
		{:else}
			<p>Belum ada pasangan.</p>
		{/each}
		<form method="POST" action="?/add_partner">
			<label>Posisi<select name="position"><option value="1">1</option><option value="2">2</option></select></label>
			<label>Nama tampil<input name="displayName" required maxlength="160" /></label>
			<label>Nama lengkap<input name="fullName" maxlength="240" /></label>
			<label>Profil<textarea name="profile" maxlength="2000"></textarea></label>
			<label>Keluarga<input name="familyText" maxlength="500" /></label>
			<button type="submit">Simpan pasangan</button>
		</form>
	</article>

	<!-- Events -->
	<article>
		<h2>Acara</h2>
		{#each events as event (event.id)}
			<p>
				<b>{event.title}</b> ({event.kind}) — {event.venue}, {event.timeZone}
			</p>
			<form method="POST" action="?/delete_event">
				<input type="hidden" name="eventId" value={event.id} />
				<button type="submit">Hapus</button>
			</form>
		{:else}
			<p>Belum ada acara.</p>
		{/each}
		<form method="POST" action="?/add_event">
			<label>Jenis
				<select name="kind"><option value="akad">Akad</option><option value="resepsi">Resepsi</option><option value="other">Lainnya</option></select>
			</label>
			<label>Judul<input name="title" required /></label>
			<label>Mulai (ISO)<input name="startsAt" placeholder="2026-06-12T09:00:00+07:00" required /></label>
			<label>Selesai (opsional)<input name="endsAt" placeholder="2026-06-12T11:00:00+07:00" /></label>
			<label>Zona waktu<input name="timeZone" value="Asia/Jakarta" required /></label>
			<label>Tempat<input name="venue" required /></label>
			<label>Alamat<input name="address" required /></label>
			<label>URL peta (https)<input name="mapUrl" placeholder="https://…" /></label>
			<button type="submit">Tambah acara</button>
		</form>
	</article>

	<!-- Stories -->
	<article>
		<h2>Cerita</h2>
		{#each stories as story (story.id)}
			<p><b>{story.title}</b>{#if story.occurredOn} ({story.occurredOn}){/if}</p>
			<form method="POST" action="?/delete_story">
				<input type="hidden" name="storyId" value={story.id} />
				<button type="submit">Hapus</button>
			</form>
		{:else}
			<p>Belum ada cerita.</p>
		{/each}
		<form method="POST" action="?/add_story">
			<label>Judul<input name="title" required /></label>
			<label>Tanggal (YYYY-MM-DD)<input name="occurredOn" placeholder="2025-02-10" /></label>
			<label>Isi<textarea name="body" required maxlength="10000"></textarea></label>
			<button type="submit">Tambah cerita</button>
		</form>
	</article>

	<!-- Gifts -->
	<article>
		<h2>Hadiah (display only)</h2>
		{#each gifts as gift (gift.id)}
			<p>
				<b>{gift.provider}</b> — {gift.accountName} {gift.accountNumber}
				<span class="meta">{gift.visible ? 'Tampil' : 'Sembunyi'}</span>
			</p>
			<form method="POST" action="?/delete_gift">
				<input type="hidden" name="giftId" value={gift.id} />
				<button type="submit">Hapus</button>
			</form>
		{:else}
			<p>Belum ada rekening.</p>
		{/each}
		<form method="POST" action="?/add_gift">
			<label>Posisi<input type="number" name="position" value="1" min="0" max="999" required /></label>
			<label>Provider<input name="provider" required /></label>
			<label>Atas nama<input name="accountName" required /></label>
			<label>Nomor rekening<input name="accountNumber" required /></label>
			<label class="check"><input type="checkbox" name="visible" /> Tampilkan di publik</label>
			<button type="submit">Simpan hadiah</button>
		</form>
	</article>

	<!-- Media upload -->
	<article>
		<h2>Media</h2>
		<form method="POST" action="?/upload" enctype="multipart/form-data">
			<label>Berkas<input type="file" name="file" accept="image/jpeg,image/png,image/webp,audio/mpeg,audio/ogg" required /></label>
			<label>Peran<select name="role">
				<option value="gallery">Galeri</option><option value="cover">Cover</option>
				<option value="profile">Profil</option><option value="story">Story</option>
				<option value="social">Social</option><option value="audio">Audio</option>
			</select></label>
			<label>Posisi<input type="number" name="position" value="0" min="0" max="999" /></label>
			<label>Alt text<input name="altText" maxlength="240" /></label>
			<button type="submit">Unggah media</button>
		</form>
	</article>

	<!-- Theme -->
	<article>
		<h2>Tema</h2>
		<p>
			Aktif: <b>{currentTheme?.displayName ?? invitation.themeSlug ?? 'tidak diketahui'}</b>
			({invitation.themeSlug ?? '-'} {invitation.themeVersion ?? ''})
		</p>
		{#if unsupportedList.length}
			<p class="notice" role="alert">
				Fitur tidak tampil pada tema tujuan: {unsupportedList.join(', ')}. Centang konfirmasi lalu simpan ulang.
			</p>
		{/if}
		<form method="POST" action="?/select_theme">
			<input type="hidden" name="revision" value={invitation.revision} />
			<label>Tema
				<select name="slug">
					{#each themes as theme (theme.slug + '@' + theme.version)}
						<option value={theme.slug} selected={theme.slug === invitation.themeSlug}>
							{theme.displayName} ({theme.version})
						</option>
					{:else}
						<option value="">Tidak ada tema tersedia</option>
					{/each}
				</select>
			</label>
			<label>Versi<input name="version" value={invitation.themeVersion ?? themes[0]?.version ?? '1.0.0'} required /></label>
			{#each unsupportedList as feature (feature)}
				<label class="check">
					<input type="checkbox" name="confirmedUnsupported" value={feature} />
					Saya paham fitur <b>{feature}</b> tidak tampil pada tema tujuan
				</label>
			{/each}
			<button type="submit">Simpan tema</button>
		</form>
	</article>

	<!-- Publish / unpublish / preview -->
	<article>
		<h2>Publikasi</h2>
		{#if invitation.status === 'published'}
			<p>Undangan terbit. Tautan publik aktif.</p>
		{:else}
			<p>Undangan masih draft. Belum tampil di publik.</p>
		{/if}
		{#if invitation.status === 'published'}
			<form method="POST" action="?/unpublish">
				<label class="check"><input type="checkbox" name="confirm" value="yes" required /> Saya yakin membatalkan publikasi</label>
				<button type="submit">Batal Publikasi</button>
			</form>
		{:else}
			<form method="POST" action="?/publish">
				<label class="check"><input type="checkbox" name="confirm" value="yes" required /> Saya yakin menerbitkan undangan ini</label>
				<button type="submit">Terbitkan</button>
			</form>
		{/if}
		<p class="preview-link">
			<a href="/invitation/{invitation.slug}" target="_blank" rel="noopener noreferrer">Lihat publik</a>
			{#if invitation.status !== 'published'}
				<span class="meta">(draft: publik akan 404 sampai terbit)</span>
			{/if}
		</p>
	</article>
</section>

<style>
	.back { color: #765a49; text-decoration: none; }
	.heading { display: flex; justify-content: space-between; align-items: end; margin: 28px 0; }
	.eyebrow { letter-spacing: .16em; font-size: .72rem; color: #8c6e58; }
	h1 { font: italic clamp(2.2rem,5vw,4rem) Georgia, serif; margin: .2rem 0; }
	.status { padding: 8px 12px; border-radius: 20px; background: #eee6df; text-transform: capitalize; }
	.published { background: #deefe1; color: #356a42; }
	.notice { padding: 15px 18px; background: #fff4d6; border: 1px solid #ead5a0; border-radius: 8px; margin-bottom: 20px; }
	.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
	article { background: #fff; border: 1px solid #eadfd3; border-radius: 12px; padding: 22px; }
	h2 { font: 1.4rem Georgia, serif; margin-top: 0; }
	label { display: block; margin: 16px 0; font-size: .9rem; }
	label.check { display: flex; gap: 8px; align-items: center; }
	label.check input { width: auto; margin: 0; }
	input, textarea, select { display: block; width: 100%; box-sizing: border-box; margin-top: 6px; padding: 11px; border: 1px solid #d9cdc2; border-radius: 6px; font: inherit; background: #faf8f5; }
	textarea { min-height: 100px; resize: vertical; }
	button { padding: 9px 14px; margin-top: 6px; }
	article p { padding: 10px 0; border-bottom: 1px solid #eee1d6; }
	article form { margin-bottom: 10px; }
	.meta { color: #776; font-size: .85rem; }
	.preview-link { margin-top: 12px; }
	@media (max-width: 700px) { .grid { grid-template-columns: 1fr; } .heading { align-items: start; gap: 12px; flex-direction: column; } }
</style>
