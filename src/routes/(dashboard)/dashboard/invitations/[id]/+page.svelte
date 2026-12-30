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

<div class="editor-page">
	<a class="back" href="/dashboard/invitations">&#8592; Semua undangan</a>

	<header class="editor-header">
		<div class="editor-title">
			<p class="eyebrow">EDITOR UNDANGAN</p>
			<h1>{invitation.title}</h1>
			<p class="meta">/{invitation.slug} &middot; Revisi {invitation.revision}</p>
		</div>
		<div class="editor-actions">
			<span class={invitation.status === 'published' ? 'status published' : 'status'}>
				{invitation.status === 'published' ? 'Terbit' : 'Draft'}
			</span>
			<a class="btn secondary" href={'/dashboard/invitations/' + invitation.id + '/preview'}>Pratinjau</a>
			{#if invitation.status === 'published'}
				<a class="btn secondary" href={'/invitation/' + invitation.slug} target="_blank" rel="noopener noreferrer">Lihat publik</a>
			{/if}
		</div>
	</header>

	{#if form?.message}
		<div class="notice" role="status" aria-live="polite">{form.message}</div>
	{/if}

	<div class="editor-grid">
		<!-- Dasar -->
		<section class="card" aria-labelledby="sec-dasar">
			<h2 id="sec-dasar">Dasar</h2>
			<form method="POST" action="?/edit">
				<input type="hidden" name="revision" value={invitation.revision} />
				<label>Judul undangan<input name="title" value={invitation.title} required maxlength="160" /></label>
				<div class="two-col">
					<label>Pasangan 1<input name="partnerOne" value={partnerOne} required maxlength="80" /></label>
					<label>Pasangan 2<input name="partnerTwo" value={partnerTwo} required maxlength="80" /></label>
				</div>
				<label>Teks penutup<textarea name="closingText" maxlength="2000">{invitation.closingText ?? ''}</textarea></label>
				<div class="checks">
					<label class="check"><input type="checkbox" name="rsvpEnabled" checked={invitation.rsvpEnabled} /> RSVP aktif</label>
					<label class="check"><input type="checkbox" name="wishesEnabled" checked={invitation.wishesEnabled} /> Ucapan aktif</label>
				</div>
				<button class="btn primary" type="submit">Simpan</button>
			</form>
		</section>

		<!-- Publikasi -->
		<section class="card" aria-labelledby="sec-publikasi">
			<h2 id="sec-publikasi">Publikasi</h2>
			{#if invitation.status === 'published'}
				<p class="hint">Undangan terbit. Tautan publik aktif di <code>/invitation/{invitation.slug}</code>.</p>
				<form method="POST" action="?/unpublish">
					<label class="check"><input type="checkbox" name="confirm" value="yes" required /> Saya yakin membatalkan publikasi</label>
					<button class="btn danger" type="submit">Batal Publikasi</button>
				</form>
			{:else}
				<p class="hint">Undangan masih draft. Belum tampil di publik sampai diterbitkan.</p>
				<form method="POST" action="?/publish">
					<label class="check"><input type="checkbox" name="confirm" value="yes" required /> Saya yakin menerbitkan undangan ini</label>
					<button class="btn primary" type="submit">Terbitkan</button>
				</form>
			{/if}
		</section>

		<!-- Pasangan -->
		<section class="card" aria-labelledby="sec-pasangan">
			<h2 id="sec-pasangan">Pasangan</h2>
			{#if partners.length}
				<ul class="item-list">
					{#each partners as partner (partner.id)}
						<li><b>{partner.position}.</b> {partner.displayName}{#if partner.fullName} &mdash; {partner.fullName}{/if}</li>
					{/each}
				</ul>
			{:else}
				<p class="hint">Belum ada pasangan.</p>
			{/if}
			<form method="POST" action="?/add_partner">
				<div class="two-col">
					<label>Posisi<select name="position"><option value="1">1</option><option value="2">2</option></select></label>
					<label>Nama tampil<input name="displayName" required maxlength="160" /></label>
				</div>
				<label>Nama lengkap<input name="fullName" maxlength="240" /></label>
				<label>Profil<textarea name="profile" maxlength="2000"></textarea></label>
				<label>Keluarga<input name="familyText" maxlength="500" /></label>
				<button class="btn primary" type="submit">Simpan pasangan</button>
			</form>
		</section>

		<!-- Acara -->
		<section class="card" aria-labelledby="sec-acara">
			<h2 id="sec-acara">Acara</h2>
			{#if events.length}
				<ul class="item-list">
					{#each events as event (event.id)}
						<li class="item-row">
							<span><b>{event.title}</b> ({event.kind}) &mdash; {event.venue}, {event.timeZone}</span>
							<form method="POST" action="?/delete_event">
								<input type="hidden" name="eventId" value={event.id} />
								<button class="btn ghost" type="submit">Hapus</button>
							</form>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="hint">Belum ada acara.</p>
			{/if}
			<form method="POST" action="?/add_event">
				<div class="two-col">
					<label>Jenis
						<select name="kind"><option value="akad">Akad</option><option value="resepsi">Resepsi</option><option value="other">Lainnya</option></select>
					</label>
					<label>Judul<input name="title" required /></label>
				</div>
				<div class="two-col">
					<label>Mulai (ISO)<input name="startsAt" placeholder="2026-06-12T09:00:00+07:00" required /></label>
					<label>Selesai (opsional)<input name="endsAt" placeholder="2026-06-12T11:00:00+07:00" /></label>
				</div>
				<div class="two-col">
					<label>Zona waktu<input name="timeZone" value="Asia/Jakarta" required /></label>
					<label>Tempat<input name="venue" required /></label>
				</div>
				<label>Alamat<input name="address" required /></label>
				<label>URL peta (https)<input name="mapUrl" placeholder="https://…" /></label>
				<button class="btn primary" type="submit">Tambah acara</button>
			</form>
		</section>

		<!-- Cerita -->
		<section class="card" aria-labelledby="sec-cerita">
			<h2 id="sec-cerita">Cerita</h2>
			{#if stories.length}
				<ul class="item-list">
					{#each stories as story (story.id)}
						<li class="item-row">
							<span><b>{story.title}</b>{#if story.occurredOn} ({story.occurredOn}){/if}</span>
							<form method="POST" action="?/delete_story">
								<input type="hidden" name="storyId" value={story.id} />
								<button class="btn ghost" type="submit">Hapus</button>
							</form>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="hint">Belum ada cerita.</p>
			{/if}
			<form method="POST" action="?/add_story">
				<div class="two-col">
					<label>Judul<input name="title" required /></label>
					<label>Tanggal (YYYY-MM-DD)<input name="occurredOn" placeholder="2025-02-10" /></label>
				</div>
				<label>Isi<textarea name="body" required maxlength="10000"></textarea></label>
				<button class="btn primary" type="submit">Tambah cerita</button>
			</form>
		</section>

		<!-- Hadiah -->
		<section class="card" aria-labelledby="sec-hadiah">
			<h2 id="sec-hadiah">Hadiah</h2>
			<p class="hint">Rekening hanya ditampilkan, tidak ada alur pembayaran.</p>
			{#if gifts.length}
				<ul class="item-list">
					{#each gifts as gift (gift.id)}
						<li class="item-row">
							<span><b>{gift.provider}</b> &mdash; {gift.accountName} {gift.accountNumber} <span class="meta">{gift.visible ? 'Tampil' : 'Sembunyi'}</span></span>
							<form method="POST" action="?/delete_gift">
								<input type="hidden" name="giftId" value={gift.id} />
								<button class="btn ghost" type="submit">Hapus</button>
							</form>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="hint">Belum ada rekening.</p>
			{/if}
			<form method="POST" action="?/add_gift">
				<div class="two-col">
					<label>Posisi<input type="number" name="position" value="1" min="0" max="999" required /></label>
					<label>Provider<input name="provider" required /></label>
				</div>
				<div class="two-col">
					<label>Atas nama<input name="accountName" required /></label>
					<label>Nomor rekening<input name="accountNumber" required /></label>
				</div>
				<label class="check"><input type="checkbox" name="visible" /> Tampilkan di publik</label>
				<button class="btn primary" type="submit">Simpan hadiah</button>
			</form>
		</section>

		<!-- Media -->
		<section class="card" aria-labelledby="sec-media">
			<h2 id="sec-media">Media</h2>
			<p class="hint">Format JPG, PNG, WebP, MP3, atau OGG. Batas ukuran mengikuti validasi server.</p>
			<form method="POST" action="?/upload" enctype="multipart/form-data">
				<label>Berkas<input type="file" name="file" accept="image/jpeg,image/png,image/webp,audio/mpeg,audio/ogg" required /></label>
				<div class="two-col">
					<label>Peran<select name="role">
						<option value="gallery">Galeri</option><option value="cover">Cover</option>
						<option value="profile">Profil</option><option value="story">Story</option>
						<option value="social">Social</option><option value="audio">Audio</option>
					</select></label>
					<label>Posisi<input type="number" name="position" value="0" min="0" max="999" /></label>
				</div>
				<label>Alt text<input name="altText" maxlength="240" /></label>
				<button class="btn primary" type="submit">Unggah media</button>
			</form>
		</section>

		<!-- Tema -->
		<section class="card" aria-labelledby="sec-tema">
			<h2 id="sec-tema">Tema</h2>
			<p class="hint">Aktif: <b>{currentTheme?.displayName ?? invitation.themeSlug ?? 'tidak diketahui'}</b> ({invitation.themeSlug ?? '-'} {invitation.themeVersion ?? ''})</p>
			{#if unsupportedList.length}
				<p class="notice warn" role="alert">
					Fitur tidak tampil pada tema tujuan: {unsupportedList.join(', ')}. Centang konfirmasi lalu simpan ulang.
				</p>
			{/if}
			<form method="POST" action="?/select_theme">
				<input type="hidden" name="revision" value={invitation.revision} />
				<div class="two-col">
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
				</div>
				{#each unsupportedList as feature (feature)}
					<label class="check">
						<input type="checkbox" name="confirmedUnsupported" value={feature} />
						Saya paham fitur <b>{feature}</b> tidak tampil pada tema tujuan
					</label>
				{/each}
				<button class="btn primary" type="submit">Simpan tema</button>
			</form>
		</section>
	</div>
</div>

<style>
	.editor-page { display: grid; gap: var(--space-24); }
	.back { font-size: 0.875rem; text-decoration: none; }
	.editor-header { display: flex; justify-content: space-between; align-items: end; gap: var(--space-16); flex-wrap: wrap; }
	.eyebrow { letter-spacing: 0.14em; font-size: 0.75rem; color: var(--color-accent); font-weight: 600; text-transform: uppercase; margin: 0; }
	h1 { font: italic 600 clamp(1.65rem, 4vw, 2.5rem)/1.15 var(--font-heading); margin: var(--space-8) 0; }
	.meta { color: var(--color-muted); font-size: 0.875rem; margin: 0; }
	.editor-actions { display: flex; align-items: center; gap: var(--space-12); flex-wrap: wrap; }
	.status { display: inline-flex; align-items: center; padding: 6px 12px; border-radius: 999px; background: #EEE6DF; color: #6E5C4F; font: 600 0.75rem var(--font-body); text-transform: uppercase; letter-spacing: 0.04em; }
	.status.published { background: var(--color-green-light); color: var(--color-green); }

	.btn { display: inline-flex; align-items: center; justify-content: center; gap: var(--space-8); border-radius: var(--radius-sm); border: 1px solid transparent; padding: 10px 16px; font: 500 0.9375rem var(--font-body); cursor: pointer; text-decoration: none; transition: background var(--transition-fast), border-color var(--transition-fast); }
	.btn:focus-visible { outline: var(--focus-ring); outline-offset: 2px; }
	.btn.primary { background: var(--color-accent); color: #fff; }
	.btn.primary:hover { background: var(--color-accent-hover); }
	.btn.secondary { background: var(--color-surface); color: var(--color-ink); border-color: var(--color-border); }
	.btn.secondary:hover { border-color: var(--color-border-hover); }
	.btn.ghost { background: transparent; color: var(--color-muted); border-color: transparent; padding: 6px 10px; font-size: 0.875rem; }
	.btn.ghost:hover { background: rgba(62, 52, 43, 0.06); color: var(--color-ink); }
	.btn.danger { background: var(--color-danger); color: #fff; }

	.notice { padding: var(--space-12) var(--space-16); border-radius: var(--radius-sm); border: 1px solid #DCEEE2; background: var(--color-green-light); color: var(--color-green); font-size: 0.9375rem; }
	.notice.warn { border-color: #EAD5A0; background: #FFF4D6; color: #7A5B00; }

	.editor-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-24); align-items: start; }
	.card { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: var(--space-24); }
	h2 { font: 600 1.25rem var(--font-heading); margin: 0 0 var(--space-16); }
	.hint { color: var(--color-muted); font-size: 0.875rem; margin: 0 0 var(--space-12); }
	.two-col { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-12); }

	label { display: block; margin-bottom: var(--space-12); font-size: 0.875rem; color: var(--color-muted); }
	label.check { display: flex; align-items: center; gap: var(--space-8); color: var(--color-ink); }
	label.check input { width: 18px; height: 18px; margin: 0; accent-color: var(--color-accent); flex-shrink: 0; }
	input, textarea, select { display: block; width: 100%; box-sizing: border-box; margin-top: var(--space-4); padding: 10px 12px; border: 1px solid var(--color-border); border-radius: var(--radius-sm); font: 1rem var(--font-body); background: var(--color-surface); color: var(--color-ink); }
	textarea { min-height: 96px; resize: vertical; }
	input:focus-visible, textarea:focus-visible, select:focus-visible { outline: var(--focus-ring); border-color: var(--color-accent); }

	.item-list { list-style: none; margin: 0 0 var(--space-16); padding: 0; display: grid; }
	.item-list li { padding: var(--space-12) 0; border-top: 1px solid var(--color-border); font-size: 0.9375rem; }
	.item-list li:first-child { border-top: 0; }
	.item-row { display: flex; justify-content: space-between; align-items: center; gap: var(--space-12); }
	.item-row span { min-width: 0; overflow-wrap: anywhere; }

	@media (max-width: 900px) {
		.editor-grid { grid-template-columns: 1fr; }
	}
	@media (max-width: 560px) {
		.two-col { grid-template-columns: 1fr; }
		.editor-header { align-items: stretch; }
		.editor-actions { width: 100%; }
		.editor-actions .btn { flex: 1; }
	}
</style>
