<script lang="ts">
	import type { PageProps } from './$types';
	import Button from '$lib/components/ui/Button.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import Alert from '$lib/components/ui/Alert.svelte';
	import { onMount } from 'svelte';

	let { data, form }: PageProps = $props();
	let activeSection = $state('sec-dasar');
	onMount(() => {
		const requested = window.location.hash.slice(1);
		if (sections.some((section) => section.id === requested)) activeSection = requested;
	});
	function selectSection(id: string) {
		activeSection = id;
		history.replaceState(null, '', `#${id}`);
	}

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

	const sections = [
		{ id: 'sec-dasar', label: 'Dasar' },
		{ id: 'sec-publikasi', label: 'Publikasi' },
		{ id: 'sec-pasangan', label: 'Pasangan' },
		{ id: 'sec-acara', label: 'Acara' },
		{ id: 'sec-media', label: 'Media' },
		{ id: 'sec-cerita', label: 'Cerita' },
		{ id: 'sec-hadiah', label: 'Hadiah' },
		{ id: 'sec-tema', label: 'RSVP & Tema' }
	];

	const messageTone = $derived(
		form?.message && /disimpan|dihapus|ditambahkan|terbit|diunggah|dibuat/i.test(form.message)
			? 'success'
			: 'info'
	);
</script>

<div class="space-y-6 min-w-0">
	<a class="link link-hover text-sm inline-flex items-center gap-1" href="/dashboard/invitations">← Semua undangan</a>

	<!-- Editor header: status, save state, preview, publish -->
	<header class="card bg-base-100 border border-base-300 shadow-sm">
		<div class="card-body p-5 sm:p-6 gap-4">
			<div class="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-4">
				<div class="space-y-1 min-w-0">
					<p class="section-eyebrow text-primary">EDITOR UNDANGAN</p>
					<h1 class="text-2xl sm:text-3xl font-bold font-display italic break-words">{invitation.title}</h1>
					<p class="text-sm text-base-content/60">/{invitation.slug} &middot; Revisi {invitation.revision}</p>
				</div>

				<div class="flex flex-wrap items-center gap-2 sm:gap-3">
					<span
						class="status badge badge-md {invitation.status === 'published' ? 'badge-success' : 'badge-warning'} inline-flex items-center h-auto min-h-8 w-fit gap-1 px-3 py-2 font-semibold whitespace-nowrap"
					>
						{#if invitation.status === 'published'}
							<svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg>
						{:else}
							<svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M3 20h3l11-11a2.8 2.8 0 0 0-4-4L2 16v4"/></svg>
						{/if}
						{invitation.status === 'published' ? 'Terbit' : 'Draft'}
					</span>

					<a
						class="btn btn-outline btn-sm"
						href={'/dashboard/invitations/' + invitation.id + '/preview'}
						aria-label="Buka pratinjau undangan"
					>
						Pratinjau
					</a>
					{#if invitation.status === 'published'}
						<a
							class="btn btn-ghost btn-sm"
							href={'/invitation/' + invitation.slug}
							target="_blank"
							rel="noopener noreferrer"
							aria-label="Lihat halaman publik undangan"
						>
							Lihat publik
						</a>
					{/if}
				</div>
			</div>

			{#if form?.message}
				<Alert tone={messageTone}>{form.message}</Alert>
			{/if}
		</div>
	</header>

	<!-- Editor tabs: satu bagian dibuka pada satu waktu agar form tetap ringkas. -->
	<div class="tabs tabs-border border-b border-base-300 overflow-x-auto" role="tablist" aria-label="Bagian editor">
		{#each sections as section (section.id)}
			<a href={'#' + section.id} role="tab" class="tab tab-md whitespace-nowrap {activeSection === section.id ? 'tab-active' : ''}" aria-selected={activeSection === section.id} aria-controls={section.id} onclick={() => selectSection(section.id)}>
				{section.label}
			</a>
		{/each}
	</div>

	<div class="grid grid-cols-1 gap-5">
		<!-- Dasar -->
		<section id="sec-dasar" class={activeSection === 'sec-dasar' ? 'card bg-base-100 border border-base-300 shadow-sm scroll-mt-24' : 'hidden'} aria-labelledby="h-dasar">
			<div class="card-body p-5 sm:p-6 gap-4">
				<h2 id="h-dasar" class="card-title text-lg">Dasar</h2>
				<form method="POST" action="?/edit" class="grid grid-cols-1 gap-4">
					<input type="hidden" name="revision" value={invitation.revision} />

					<label class="form-control w-full">
						<span class="label-text py-1">Judul undangan</span>
						<input name="title" value={invitation.title} required maxlength="160" class="input input-bordered w-full" />
					</label>

					<div class="grid sm:grid-cols-2 gap-4">
						<label class="form-control w-full">
							<span class="label-text py-1">Pasangan 1</span>
							<input name="partnerOne" value={partnerOne} required maxlength="80" class="input input-bordered w-full" />
						</label>
						<label class="form-control w-full">
							<span class="label-text py-1">Pasangan 2</span>
							<input name="partnerTwo" value={partnerTwo} required maxlength="80" class="input input-bordered w-full" />
						</label>
					</div>

					<label class="form-control w-full">
						<span class="label-text py-1">Teks penutup</span>
						<textarea name="closingText" maxlength="2000" class="textarea textarea-bordered w-full">{invitation.closingText ?? ''}</textarea>
					</label>

					<div class="flex flex-wrap gap-6">
						<label class="label cursor-pointer gap-2">
							<input type="checkbox" name="rsvpEnabled" checked={invitation.rsvpEnabled} class="toggle toggle-primary toggle-sm" />
							<span class="label-text">RSVP aktif</span>
						</label>
						<label class="label cursor-pointer gap-2">
							<input type="checkbox" name="wishesEnabled" checked={invitation.wishesEnabled} class="toggle toggle-primary toggle-sm" />
							<span class="label-text">Ucapan aktif</span>
						</label>
					</div>

					<div><Button type="submit" variant="primary">Simpan</Button></div>
				</form>
			</div>
		</section>

		<!-- Publikasi -->
		<section id="sec-publikasi" class={activeSection === 'sec-publikasi' ? 'card bg-base-100 border border-base-300 shadow-sm scroll-mt-24' : 'hidden'} aria-labelledby="h-publikasi">
			<div class="card-body p-5 sm:p-6 gap-4">
				<h2 id="h-publikasi" class="card-title text-lg">Publikasi</h2>
				{#if invitation.status === 'published'}
					<p class="text-sm text-base-content/70">
						Undangan terbit. Tautan publik aktif di <code class="bg-base-200 px-1 rounded">/invitation/{invitation.slug}</code>.
					</p>
					<form method="POST" action="?/unpublish" class="grid grid-cols-1 gap-3">
						<label class="label cursor-pointer gap-2 justify-start">
							<input type="checkbox" name="confirm" value="yes" required class="checkbox checkbox-error checkbox-sm" />
							<span class="label-text">Saya yakin membatalkan publikasi</span>
						</label>
						<div><Button type="submit" variant="danger">Batal Publikasi</Button></div>
					</form>
				{:else}
					<p class="text-sm text-base-content/70">Undangan masih draft. Belum tampil di publik sampai diterbitkan.</p>
					<form method="POST" action="?/publish" class="grid grid-cols-1 gap-3">
						<label class="label cursor-pointer gap-2 justify-start">
							<input type="checkbox" name="confirm" value="yes" required class="checkbox checkbox-primary checkbox-sm" />
							<span class="label-text">Saya yakin menerbitkan undangan ini</span>
						</label>
						<div><Button type="submit" variant="primary">Terbitkan</Button></div>
					</form>
				{/if}
			</div>
		</section>

		<!-- Pasangan -->
		<section id="sec-pasangan" class={activeSection === 'sec-pasangan' ? 'card bg-base-100 border border-base-300 shadow-sm scroll-mt-24' : 'hidden'} aria-labelledby="h-pasangan">
			<div class="card-body p-5 sm:p-6 gap-4">
				<h2 id="h-pasangan" class="card-title text-lg">Pasangan</h2>

				{#if partners.length}
					<ul class="list bg-base-200 border border-base-300 rounded-box">
						{#each partners as partner (partner.id)}
							<li class="list-row p-3 gap-3">
								<span class="badge badge-ghost">{partner.position}</span>
								<span class="min-w-0 break-words">
									{partner.displayName}{#if partner.fullName} &mdash; {partner.fullName}{/if}
								</span>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="text-sm text-base-content/60">Belum ada pasangan.</p>
				{/if}

				<form method="POST" action="?/add_partner" class="grid grid-cols-1 gap-4 border-t border-base-300 pt-4">
					<div class="grid sm:grid-cols-2 gap-4">
						<label class="form-control w-full">
							<span class="label-text py-1">Posisi</span>
							<select name="position" class="select select-bordered w-full">
								<option value="1">1</option>
								<option value="2">2</option>
							</select>
						</label>
						<label class="form-control w-full">
							<span class="label-text py-1">Nama tampil</span>
							<input name="displayName" required maxlength="160" class="input input-bordered w-full" />
						</label>
					</div>
					<label class="form-control w-full">
						<span class="label-text py-1">Nama lengkap</span>
						<input name="fullName" maxlength="240" class="input input-bordered w-full" />
					</label>
					<label class="form-control w-full">
						<span class="label-text py-1">Profil</span>
						<textarea name="profile" maxlength="2000" class="textarea textarea-bordered w-full"></textarea>
					</label>
					<label class="form-control w-full">
						<span class="label-text py-1">Keluarga</span>
						<input name="familyText" maxlength="500" class="input input-bordered w-full" />
					</label>
					<div><Button type="submit" variant="primary">Simpan pasangan</Button></div>
				</form>
			</div>
		</section>

		<!-- Acara -->
		<section id="sec-acara" class={activeSection === 'sec-acara' ? 'card bg-base-100 border border-base-300 shadow-sm scroll-mt-24' : 'hidden'} aria-labelledby="h-acara">
			<div class="card-body p-5 sm:p-6 gap-4">
				<h2 id="h-acara" class="card-title text-lg">Acara</h2>

				{#if events.length}
					<div class="overflow-x-auto">
						<table class="table table-sm">
							<thead>
								<tr><th>Judul</th><th>Jenis</th><th>Tempat</th><th class="text-right">Aksi</th></tr>
							</thead>
							<tbody>
								{#each events as event (event.id)}
									<tr>
										<td class="font-medium">{event.title}</td>
										<td>{event.kind}</td>
										<td class="break-words">{event.venue}, {event.timeZone}</td>
										<td class="text-right">
											<form method="POST" action="?/delete_event">
												<input type="hidden" name="eventId" value={event.id} />
												<Button type="submit" variant="ghost" size="sm">Hapus</Button>
											</form>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<p class="text-sm text-base-content/60">Belum ada acara.</p>
				{/if}

				<form method="POST" action="?/add_event" class="grid grid-cols-1 gap-4 border-t border-base-300 pt-4">
					<div class="grid sm:grid-cols-2 gap-4">
						<label class="form-control w-full">
							<span class="label-text py-1">Jenis</span>
							<select name="kind" class="select select-bordered w-full">
								<option value="akad">Akad</option>
								<option value="resepsi">Resepsi</option>
								<option value="other">Lainnya</option>
							</select>
						</label>
						<label class="form-control w-full">
							<span class="label-text py-1">Judul</span>
							<input name="title" required class="input input-bordered w-full" />
						</label>
					</div>
					<div class="grid sm:grid-cols-2 gap-4">
						<label class="form-control w-full">
							<span class="label-text py-1">Mulai (ISO)</span>
							<input name="startsAt" placeholder="2026-06-12T09:00:00+07:00" required class="input input-bordered w-full" />
						</label>
						<label class="form-control w-full">
							<span class="label-text py-1">Selesai (opsional)</span>
							<input name="endsAt" placeholder="2026-06-12T11:00:00+07:00" class="input input-bordered w-full" />
						</label>
					</div>
					<div class="grid sm:grid-cols-2 gap-4">
						<label class="form-control w-full">
							<span class="label-text py-1">Zona waktu</span>
							<input name="timeZone" value="Asia/Jakarta" required class="input input-bordered w-full" />
						</label>
						<label class="form-control w-full">
							<span class="label-text py-1">Tempat</span>
							<input name="venue" required class="input input-bordered w-full" />
						</label>
					</div>
					<label class="form-control w-full">
						<span class="label-text py-1">Alamat</span>
						<input name="address" required class="input input-bordered w-full" />
					</label>
					<label class="form-control w-full">
						<span class="label-text py-1">URL peta (https)</span>
						<input name="mapUrl" placeholder="https://…" class="input input-bordered w-full" />
					</label>
					<div><Button type="submit" variant="primary">Tambah acara</Button></div>
				</form>
			</div>
		</section>

		<!-- Media -->
		<section id="sec-media" class={activeSection === 'sec-media' ? 'card bg-base-100 border border-base-300 shadow-sm scroll-mt-24' : 'hidden'} aria-labelledby="h-media">
			<div class="card-body p-5 sm:p-6 gap-4">
				<h2 id="h-media" class="card-title text-lg">Media</h2>
				<p class="text-sm text-base-content/60">
					Format JPG, PNG, WebP, MP3, atau OGG. Batas ukuran mengikuti validasi server.
				</p>
				<form method="POST" action="?/upload" enctype="multipart/form-data" class="grid grid-cols-1 gap-4">
					<label class="form-control w-full">
						<span class="label-text py-1">Berkas</span>
						<input
							type="file"
							name="file"
							accept="image/jpeg,image/png,image/webp,audio/mpeg,audio/ogg"
							required
							class="file-input file-input-bordered w-full"
						/>
					</label>
					<div class="grid sm:grid-cols-2 gap-4">
						<label class="form-control w-full">
							<span class="label-text py-1">Peran</span>
							<select name="role" class="select select-bordered w-full">
								<option value="gallery">Galeri</option>
								<option value="cover">Cover</option>
								<option value="profile">Profil</option>
								<option value="story">Story</option>
								<option value="social">Social</option>
								<option value="audio">Audio</option>
							</select>
						</label>
						<label class="form-control w-full">
							<span class="label-text py-1">Posisi</span>
							<input type="number" name="position" value="0" min="0" max="999" class="input input-bordered w-full" />
						</label>
					</div>
					<label class="form-control w-full">
						<span class="label-text py-1">Alt text</span>
						<input name="altText" maxlength="240" class="input input-bordered w-full" />
					</label>
					<div><Button type="submit" variant="primary">Unggah media</Button></div>
				</form>
			</div>
		</section>

		<!-- Cerita -->
		<section id="sec-cerita" class={activeSection === 'sec-cerita' ? 'card bg-base-100 border border-base-300 shadow-sm scroll-mt-24' : 'hidden'} aria-labelledby="h-cerita">
			<div class="card-body p-5 sm:p-6 gap-4">
				<h2 id="h-cerita" class="card-title text-lg">Cerita</h2>

				{#if stories.length}
					<ul class="list bg-base-200 border border-base-300 rounded-box">
						{#each stories as story (story.id)}
							<li class="list-row p-3 items-center gap-3">
								<span class="min-w-0 flex-1 break-words">
									<strong>{story.title}</strong>
									{#if story.occurredOn}<span class="block text-sm text-base-content/60">{story.occurredOn}</span>{/if}
								</span>
								<form method="POST" action="?/delete_story">
									<input type="hidden" name="storyId" value={story.id} />
									<Button type="submit" variant="ghost" size="sm">Hapus</Button>
								</form>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="text-sm text-base-content/60">Belum ada cerita.</p>
				{/if}

				<form method="POST" action="?/add_story" class="grid grid-cols-1 gap-4 border-t border-base-300 pt-4">
					<div class="grid sm:grid-cols-2 gap-4">
						<label class="form-control w-full">
							<span class="label-text py-1">Judul</span>
							<input name="title" required class="input input-bordered w-full" />
						</label>
						<label class="form-control w-full">
							<span class="label-text py-1">Tanggal (YYYY-MM-DD)</span>
							<input name="occurredOn" placeholder="2025-02-10" class="input input-bordered w-full" />
						</label>
					</div>
					<label class="form-control w-full">
						<span class="label-text py-1">Isi</span>
						<textarea name="body" required maxlength="10000" class="textarea textarea-bordered w-full"></textarea>
					</label>
					<div><Button type="submit" variant="primary">Tambah cerita</Button></div>
				</form>
			</div>
		</section>

		<!-- Hadiah -->
		<section id="sec-hadiah" class={activeSection === 'sec-hadiah' ? 'card bg-base-100 border border-base-300 shadow-sm scroll-mt-24' : 'hidden'} aria-labelledby="h-hadiah">
			<div class="card-body p-5 sm:p-6 gap-4">
				<h2 id="h-hadiah" class="card-title text-lg">Hadiah</h2>
				<p class="text-sm text-base-content/60">Rekening hanya ditampilkan, tidak ada alur pembayaran.</p>

				{#if gifts.length}
					<div class="overflow-x-auto">
						<table class="table table-sm">
							<thead>
								<tr><th>Provider</th><th>Atas nama</th><th>Nomor</th><th>Status</th><th class="text-right">Aksi</th></tr>
							</thead>
							<tbody>
								{#each gifts as gift (gift.id)}
									<tr>
										<td class="font-medium">{gift.provider}</td>
										<td>{gift.accountName}</td>
										<td>{gift.accountNumber}</td>
										<td>
											<Badge tone={gift.visible ? 'success' : 'neutral'}>
												{gift.visible ? 'Tampil' : 'Sembunyi'}
											</Badge>
										</td>
										<td class="text-right">
											<form method="POST" action="?/delete_gift">
												<input type="hidden" name="giftId" value={gift.id} />
												<Button type="submit" variant="ghost" size="sm">Hapus</Button>
											</form>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<p class="text-sm text-base-content/60">Belum ada rekening.</p>
				{/if}

				<form method="POST" action="?/add_gift" class="grid grid-cols-1 gap-4 border-t border-base-300 pt-4">
					<div class="grid sm:grid-cols-2 gap-4">
						<label class="form-control w-full">
							<span class="label-text py-1">Posisi</span>
							<input type="number" name="position" value="1" min="0" max="999" required class="input input-bordered w-full" />
						</label>
						<label class="form-control w-full">
							<span class="label-text py-1">Provider</span>
							<input name="provider" required class="input input-bordered w-full" />
						</label>
					</div>
					<div class="grid sm:grid-cols-2 gap-4">
						<label class="form-control w-full">
							<span class="label-text py-1">Atas nama</span>
							<input name="accountName" required class="input input-bordered w-full" />
						</label>
						<label class="form-control w-full">
							<span class="label-text py-1">Nomor rekening</span>
							<input name="accountNumber" required class="input input-bordered w-full" />
						</label>
					</div>
					<label class="label cursor-pointer gap-2 justify-start">
						<input type="checkbox" name="visible" class="toggle toggle-primary toggle-sm" />
						<span class="label-text">Tampilkan di publik</span>
					</label>
					<div><Button type="submit" variant="primary">Simpan hadiah</Button></div>
				</form>
			</div>
		</section>

		<!-- RSVP & Tema -->
		<section id="sec-tema" class={activeSection === 'sec-tema' ? 'card bg-base-100 border border-base-300 shadow-sm scroll-mt-24' : 'hidden'} aria-labelledby="h-tema">
			<div class="card-body p-5 sm:p-6 gap-4">
				<h2 id="h-tema" class="card-title text-lg">RSVP &amp; Tema</h2>
				<p class="text-sm text-base-content/70">
					Aktif: <strong>{currentTheme?.displayName ?? invitation.themeSlug ?? 'tidak diketahui'}</strong>
					({invitation.themeSlug ?? '-'} {invitation.themeVersion ?? ''}). Pengaturan RSVP dan ucapan ada di bagian Dasar.
				</p>

				{#if unsupportedList.length}
					<Alert tone="warning">
						Fitur tidak tampil pada tema tujuan: {unsupportedList.join(', ')}. Centang konfirmasi lalu simpan ulang.
					</Alert>
				{/if}

				<form method="POST" action="?/select_theme" class="grid grid-cols-1 gap-4">
					<input type="hidden" name="revision" value={invitation.revision} />
					<div class="grid sm:grid-cols-2 gap-4">
						<label class="form-control w-full">
							<span class="label-text py-1">Tema</span>
							<select name="slug" class="select select-bordered w-full">
								{#each themes as theme (theme.slug + '@' + theme.version)}
									<option value={theme.slug} selected={theme.slug === invitation.themeSlug}>
										{theme.displayName} ({theme.version})
									</option>
								{:else}
									<option value="">Tidak ada tema tersedia</option>
								{/each}
							</select>
						</label>
						<label class="form-control w-full">
							<span class="label-text py-1">Versi</span>
							<input
								name="version"
								value={invitation.themeVersion ?? themes[0]?.version ?? '1.0.0'}
								required
								class="input input-bordered w-full"
							/>
						</label>
					</div>

					{#each unsupportedList as feature (feature)}
						<label class="label cursor-pointer gap-2 justify-start">
							<input type="checkbox" name="confirmedUnsupported" value={feature} class="checkbox checkbox-primary checkbox-sm" />
							<span class="label-text">Saya paham fitur <strong>{feature}</strong> tidak tampil pada tema tujuan</span>
						</label>
					{/each}

					<div><Button type="submit" variant="primary">Simpan tema</Button></div>
				</form>
			</div>
		</section>
	</div>
</div>
