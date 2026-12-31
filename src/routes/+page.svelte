<script lang="ts">
	import '$lib/styles/app.css';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import Button from '$lib/components/ui/Button.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';

	let { data }: PageProps = $props();

	const categories = $derived([...new Set(data.catalog.map((theme) => theme.category))]);
	let activeCategory = $state('Semua');
	const visibleThemes = $derived(
		activeCategory === 'Semua' ? data.catalog : data.catalog.filter((t) => t.category === activeCategory)
	);
	// Katalog dengan satu tema ditampilkan sebagai kartu lebar (bukan grid yang
	// menyisakan dua kolom kosong).
	const singleTheme = $derived(visibleThemes.length === 1 ? visibleThemes[0] : null);
</script>

<svelte:head>
	<title>Kembang Undangan — Koleksi undangan pernikahan</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="ui-app min-h-svh flex flex-col bg-base-100 text-base-content font-sans">
	<header
		class="navbar bg-base-100/95 backdrop-blur border-b border-base-300 sticky top-0 z-40 px-4 sm:px-6 gap-2"
	>
		<div class="flex-1 min-w-0">
			<a
				href={resolve('/')}
				class="btn btn-ghost text-base sm:text-lg normal-case font-semibold px-2 min-w-0 shrink"
			>
				<svg
					aria-hidden="true"
					viewBox="0 0 120 74"
					width="28"
					height="18"
					fill="none"
					stroke="currentColor"
					stroke-width="3"
					class="text-primary shrink-0"
				>
					<path
						d="M60 69Q23 32 60 4Q97 32 60 69ZM60 69Q22 68 17 21Q55 22 60 69ZM60 69Q98 68 103 21Q65 22 60 69Z"
					/>
				</svg>
				<span class="font-display italic truncate">Kembang Undangan</span>
			</a>
		</div>

		<nav class="hidden md:flex shrink-0" aria-label="Navigasi utama">
			<ul class="menu menu-horizontal px-1">
				<li><a href="#katalog" class="text-base-content">Tema</a></li>
				<li><a href="#cara-kerja" class="text-base-content">Cara kerja</a></li>
			</ul>
		</nav>

		<div class="flex-none">
			<Button href="/login" variant="primary" size="sm">Masuk dashboard</Button>
		</div>
	</header>

	<main class="flex-1 w-full">
		<section class="app-container py-10 md:py-[4.25rem]">
			<div class="grid md:grid-cols-2 gap-10 items-center max-w-5xl mx-auto">
				<div class="text-center md:text-left space-y-5">
					<p class="section-eyebrow text-primary">Undangan pernikahan digital</p>
					<h1
						class="text-4xl sm:text-5xl font-bold leading-tight font-display italic text-base-content"
					>
						Undangan yang hangat, elegan, dan mudah dibagikan
					</h1>
					<p class="text-base-content/70 max-w-xl mx-auto md:mx-0 leading-relaxed">
						Sapa tamu dengan nama mereka, bagikan cerita dan jadwal acara, terima RSVP dan ucapan,
						semua dari satu tautan pribadi.
					</p>
					<div class="flex flex-col sm:flex-row gap-3 justify-center md:justify-start pt-2">
						<Button href="/themes/art-sunda" variant="primary">Lihat pratinjau tema</Button>
						<Button href="#katalog" variant="outline">Jelajahi katalog</Button>
					</div>
				</div>

				<div class="card bg-base-200 border border-base-300 shadow-sm">
					<div class="card-body p-4">
						{#if data.catalog[0]}
							<div class="overflow-hidden rounded-box bg-base-100 aspect-[16/10]">
								<img
									src={data.catalog[0].previewAsset}
									alt="Pratinjau tema {data.catalog[0].displayName}"
									class="w-full h-full object-cover"
									width="800"
									height="600"
								/>
							</div>
							<div class="flex items-center justify-between pt-2 px-1">
								<div>
									<p class="font-semibold">{data.catalog[0].displayName}</p>
									<p class="text-sm text-base-content/60">
										{data.catalog[0].category} · Versi {data.catalog[0].version}
									</p>
								</div>
								<Badge tone="primary">Tema unggulan</Badge>
							</div>
						{/if}
					</div>
				</div>
			</div>
		</section>

		<section aria-label="Keunggulan" class="bg-base-200 border-y border-base-300">
			<div class="app-container py-8">
				<div class="grid sm:grid-cols-3 gap-4 max-w-5xl mx-auto">
					<div class="card bg-base-100 border border-base-300">
						<div class="card-body p-5 gap-2">
							<span class="text-primary text-xl" aria-hidden="true">&#10022;</span>
							<strong>Tautan personal tamu</strong>
							<p class="text-sm text-base-content/60">Nama tamu tampil di sampul, RSVP terikat per tamu.</p>
						</div>
					</div>
					<div class="card bg-base-100 border border-base-300">
						<div class="card-body p-5 gap-2">
							<span class="text-primary text-xl" aria-hidden="true">&#9678;</span>
							<strong>RSVP dan ucapan</strong>
							<p class="text-sm text-base-content/60">Konfirmasi hadir dan moderasi ucapan dari dashboard.</p>
						</div>
					</div>
					<div class="card bg-base-100 border border-base-300">
						<div class="card-body p-5 gap-2">
							<span class="text-primary text-xl" aria-hidden="true">&#10047;</span>
							<strong>Tema khas Indonesia</strong>
							<p class="text-sm text-base-content/60">Art Sunda sebagai tema unggulan pertama yang tersedia.</p>
						</div>
					</div>
				</div>
			</div>
		</section>

		<section id="katalog" class="app-container py-12 md:py-16">
			<div class="max-w-5xl mx-auto">
				<div class="space-y-2 mb-8 max-w-2xl">
					<p class="section-eyebrow text-primary">Katalog tema</p>
					<h2 class="section-title text-3xl font-display">Pilih tema untuk undangan Anda</h2>
					<p class="text-base-content/70">
						Hanya tema yang sudah tersedia yang ditampilkan. Setiap tema memakai data undangan yang
						sama, konten Anda tidak hilang saat berganti tema.
					</p>
				</div>

				<div class="flex flex-wrap items-center gap-2 mb-8" role="group" aria-label="Filter kategori tema">
					<button
						type="button"
						class="btn btn-sm {activeCategory === 'Semua' ? 'btn-primary' : 'btn-outline'}"
						onclick={() => (activeCategory = 'Semua')}
						aria-pressed={activeCategory === 'Semua'}
					>
						Semua
					</button>
					{#each categories as category (category)}
						<button
							type="button"
							class="btn btn-sm {activeCategory === category ? 'btn-primary' : 'btn-outline'}"
							onclick={() => (activeCategory = category)}
							aria-pressed={activeCategory === category}
						>
							{category}
						</button>
					{/each}
				</div>

				{#if singleTheme}
					<article class="card lg:card-side bg-base-100 border border-base-300 shadow-sm overflow-hidden">
						<figure class="lg:w-3/5 aspect-[16/10] lg:aspect-auto bg-base-200 relative overflow-hidden">
							<img
								src={singleTheme.previewAsset}
								alt="Pratinjau tema {singleTheme.displayName}"
								width="960"
								height="720"
								class="w-full h-full object-cover"
							/>
							{#if singleTheme.slug === 'art-sunda'}
								<span class="badge badge-primary w-fit h-auto whitespace-nowrap absolute top-3 left-3">Tema unggulan</span>
							{/if}
						</figure>
						<div class="card-body p-6 lg:p-8 gap-3 justify-center">
							<p class="text-xs uppercase tracking-wider text-primary font-semibold">
								{singleTheme.category}
							</p>
							<h3 class="card-title text-2xl font-display">{singleTheme.displayName}</h3>
							<p class="text-base-content/70 leading-relaxed">
								Tema pertama yang tersedia di katalog. Satu undangan dapat langsung memakai tema ini,
								lengkap dengan sampul, cerita, acara, galeri, RSVP, dan ucapan.
							</p>
							<p class="text-sm text-base-content/60">Versi {singleTheme.version} · Undangan digital</p>
							<div class="card-actions pt-2">
								<a
									href={resolve('/themes/art-sunda')}
									class="btn btn-primary w-full sm:w-auto"
									aria-label="Buka pratinjau {singleTheme.displayName}"
								>
									Buka pratinjau
								</a>
							</div>
						</div>
					</article>
				{:else if visibleThemes.length}
					<div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
						{#each visibleThemes as theme (theme.slug)}
							<article class="card bg-base-100 border border-base-300 shadow-sm overflow-hidden">
								<figure class="aspect-[4/3] bg-base-200 relative overflow-hidden">
									<img
										src={theme.previewAsset}
										alt="Pratinjau tema {theme.displayName}"
										width="800"
										height="600"
										loading="lazy"
										class="w-full h-full object-cover"
									/>
									{#if theme.slug === 'art-sunda'}
										<span class="badge badge-primary w-fit h-auto whitespace-nowrap absolute top-3 left-3">Tema unggulan</span>
									{/if}
								</figure>
								<div class="card-body p-5 gap-2">
									<p class="text-xs uppercase tracking-wider text-primary font-semibold">{theme.category}</p>
									<h3 class="card-title text-lg">{theme.displayName}</h3>
									<p class="text-sm text-base-content/60">Versi {theme.version} · Undangan digital</p>
									<div class="card-actions justify-end pt-2">
										<a
											href={resolve('/themes/art-sunda')}
											class="btn btn-primary btn-sm w-full"
											aria-label="Buka pratinjau {theme.displayName}"
										>
											Buka pratinjau
										</a>
									</div>
								</div>
							</article>
						{/each}
					</div>
				{:else}
					<EmptyState title="Belum ada tema" description="Belum ada tema tersedia untuk kategori ini." />
				{/if}
			</div>
		</section>

		<section id="cara-kerja" class="bg-base-200 border-y border-base-300">
			<div class="app-container py-12 md:py-16">
				<div class="max-w-5xl mx-auto">
					<div class="space-y-2 mb-8">
						<p class="section-eyebrow text-primary">Cara kerja</p>
						<h2 class="section-title text-3xl font-display">Tiga langkah menuju undangan Anda</h2>
					</div>
					<ol class="grid md:grid-cols-3 gap-5 list-none">
						<li class="card bg-base-100 border border-base-300">
							<div class="card-body p-6 items-start gap-2">
								<span
									class="badge badge-primary badge-lg w-9 h-9 rounded-full text-base font-bold"
									aria-hidden="true">1</span
								>
								<h3 class="font-semibold text-lg">Pilih tema</h3>
								<p class="text-sm text-base-content/60">
									Telusuri katalog dan buka pratinjau tema yang paling cocok dengan acara Anda.
								</p>
							</div>
						</li>
						<li class="card bg-base-100 border border-base-300">
							<div class="card-body p-6 items-start gap-2">
								<span
									class="badge badge-primary badge-lg w-9 h-9 rounded-full text-base font-bold"
									aria-hidden="true">2</span
								>
								<h3 class="font-semibold text-lg">Isi konten dan terbitkan</h3>
								<p class="text-sm text-base-content/60">
									Lengkapi pasangan, acara, cerita, dan hadiah di editor, lalu terbitkan dengan satu klik.
								</p>
							</div>
						</li>
						<li class="card bg-base-100 border border-base-300">
							<div class="card-body p-6 items-start gap-2">
								<span
									class="badge badge-primary badge-lg w-9 h-9 rounded-full text-base font-bold"
									aria-hidden="true">3</span
								>
								<h3 class="font-semibold text-lg">Bagikan tautan tamu</h3>
								<p class="text-sm text-base-content/60">
									Kirim tautan personal ke setiap tamu. Pantau RSVP dan moderasi ucapan dari dashboard.
								</p>
							</div>
						</li>
					</ol>
				</div>
			</div>
		</section>

		<section class="app-container py-12 md:py-16">
			<div class="card bg-neutral text-neutral-content max-w-5xl mx-auto">
				<div class="card-body items-center text-center p-8 md:p-12 gap-3">
					<h2 class="text-3xl font-display italic">Siap membuat undangan Anda?</h2>
					<p class="text-neutral-content/70 max-w-xl">
						Masuk ke dashboard, buat undangan pertama, dan bagikan tautan personalnya.
					</p>
					<div class="pt-2">
						<Button href="/login" variant="primary">Masuk dashboard</Button>
					</div>
				</div>
			</div>
		</section>
	</main>

	<footer class="border-t border-base-300 bg-base-100">
		<div
			class="app-container py-5 flex flex-col sm:flex-row justify-between items-center gap-3 text-sm text-base-content/60"
		>
			<span>Kembang Undangan</span>
			<span>Undangan pernikahan digital untuk Indonesia.</span>
		</div>
	</footer>
</div>
