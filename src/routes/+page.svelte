<script lang="ts">
	import { resolve } from "$app/paths";
	import type { PageProps } from "./$types";
	import Button from "$lib/components/ui/Button.svelte";

	let { data }: PageProps = $props();

	const categories = $derived([...new Set(data.catalog.map((theme) => theme.category))]);
	let activeCategory = $state("Semua");
	const visibleThemes = $derived(activeCategory === "Semua" ? data.catalog : data.catalog.filter((theme) => theme.category === activeCategory));
</script>

<svelte:head>
	<title>Kembang Undangan — Koleksi undangan pernikahan</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="ui-shell catalog-page">
	<header class="site-header">
		<div class="ui-container header-inner">
			<a class="brand" href={resolve("/")}>
				<svg aria-hidden="true" viewBox="0 0 120 74" width="28" height="18" fill="none" stroke="currentColor" stroke-width="3">
					<path d="M60 69Q23 32 60 4Q97 32 60 69ZM60 69Q22 68 17 21Q55 22 60 69ZM60 69Q98 68 103 21Q65 22 60 69Z" />
				</svg>
				Kembang Undangan
			</a>
			<nav class="header-nav" aria-label="Navigasi utama">
				<a href="#katalog">Tema</a>
				<a href="#cara-kerja">Cara kerja</a>
			</nav>
			<Button href="/login" variant="primary">Masuk dashboard</Button>
		</div>
	</header>

	<main>
		<section class="hero">
			<div class="ui-container hero-inner">
				<p class="eyebrow">Undangan pernikahan digital</p>
				<h1>Undangan yang hangat, elegan, dan mudah dibagikan</h1>
				<p class="hero-copy">Sapa tamu dengan nama mereka, bagikan cerita dan jadwal acara, terima RSVP dan ucapan, semua dari satu tautan pribadi.</p>
				<div class="hero-actions">
					<Button href={resolve("/themes/art-sunda")} variant="primary">Lihat pratinjau tema</Button>
					<Button href="#katalog" variant="secondary">Jelajahi katalog</Button>
				</div>
			</div>
		</section>

		<section class="value-strip" aria-label="Keunggulan">
			<div class="ui-container value-grid">
				<div class="value-item">
					<span class="value-icon" aria-hidden="true">&#10022;</span>
					<div>
						<strong>Tautan personal tamu</strong>
						<span>Nama tamu tampil di sampul, RSVP terikat per tamu.</span>
					</div>
				</div>
				<div class="value-item">
					<span class="value-icon" aria-hidden="true">&#9678;</span>
					<div>
						<strong>RSVP dan ucapan</strong>
						<span>Konfirmasi hadir dan moderasi ucapan dari dashboard.</span>
					</div>
				</div>
				<div class="value-item">
					<span class="value-icon" aria-hidden="true">&#10047;</span>
					<div>
						<strong>Tema khas Indonesia</strong>
						<span>Art Sunda sebagai tema unggulan pertama yang tersedia.</span>
					</div>
				</div>
			</div>
		</section>

		<section id="katalog" class="catalog-section">
			<div class="ui-container">
				<div class="section-heading">
					<p class="eyebrow">Katalog tema</p>
					<h2>Pilih tema untuk undangan Anda</h2>
					<p class="section-copy">
						Hanya tema yang sudah tersedia yang ditampilkan. Setiap tema memakai data undangan yang sama, konten Anda tidak hilang saat berganti tema.
					</p>
				</div>

				<div class="filter-bar" role="group" aria-label="Filter kategori tema">
					<button type="button" class={activeCategory === "Semua" ? "active" : ""} onclick={() => (activeCategory = "Semua")} aria-pressed={activeCategory === "Semua"}>
						Semua
					</button>
					{#each categories as category (category)}
						<button
							type="button"
							class={activeCategory === category ? "active" : ""}
							onclick={() => (activeCategory = category)}
							aria-pressed={activeCategory === category}
						>
							{category}
						</button>
					{/each}
				</div>

				<div class="theme-grid">
					{#each visibleThemes as theme (theme.slug)}
						<article class="theme-card">
							<div class="theme-preview">
								<img src={theme.previewAsset} alt="Pratinjau tema {theme.displayName}" width="800" height="600" loading="lazy" />
								<span class="theme-badge">Tema unggulan</span>
							</div>
							<div class="theme-body">
								<p class="theme-category">{theme.category}</p>
								<h3>{theme.displayName}</h3>
								<p class="theme-version">Versi {theme.version} &middot; Undangan digital</p>
								<Button href={resolve("/themes/art-sunda")} variant="primary">Buka pratinjau</Button>
							</div>
						</article>
					{:else}
						<p class="empty-catalog">Belum ada tema tersedia untuk kategori ini.</p>
					{/each}
				</div>
			</div>
		</section>

		<section id="cara-kerja" class="steps-section">
			<div class="ui-container">
				<div class="section-heading">
					<p class="eyebrow">Cara kerja</p>
					<h2>Tiga langkah menuju undangan Anda</h2>
				</div>
				<ol class="steps-grid">
					<li class="step-card">
						<span class="step-number">1</span>
						<h3>Pilih tema</h3>
						<p>Telusuri katalog dan buka pratinjau tema yang paling cocok dengan acara Anda.</p>
					</li>
					<li class="step-card">
						<span class="step-number">2</span>
						<h3>Isi konten dan terbitkan</h3>
						<p>Lengkapi pasangan, acara, cerita, dan hadiah di editor, lalu terbitkan dengan satu klik.</p>
					</li>
					<li class="step-card">
						<span class="step-number">3</span>
						<h3>Bagikan tautan tamu</h3>
						<p>Kirim tautan personal ke setiap tamu. Pantau RSVP dan moderasi ucapan dari dashboard.</p>
					</li>
				</ol>
			</div>
		</section>

		<section class="closing-cta">
			<div class="ui-container closing-inner">
				<h2>Siap membuat undangan Anda?</h2>
				<p>Masuk ke dashboard, buat undangan pertama, dan bagikan tautan personalnya.</p>
				<Button href="/login" variant="primary">Masuk dashboard</Button>
			</div>
		</section>
	</main>

	<footer class="site-footer">
		<div class="ui-container footer-inner">
			<span>Kembang Undangan</span>
			<span class="footer-note">Undangan pernikahan digital untuk Indonesia.</span>
		</div>
	</footer>
</div>

<style>
	.catalog-page {
		min-height: 100svh;
		display: flex;
		flex-direction: column;
	}
	.site-header {
		position: sticky;
		top: 0;
		z-index: 10;
		background: rgba(250, 246, 240, 0.92);
		border-bottom: 1px solid var(--color-border);
		backdrop-filter: blur(8px);
	}
	.header-inner {
		display: flex;
		align-items: center;
		gap: var(--space-24);
		padding-block: var(--space-12);
	}
	.brand {
		display: inline-flex;
		align-items: center;
		gap: var(--space-8);
		font: italic 600 1.25rem var(--font-heading);
		color: var(--color-ink);
		text-decoration: none;
	}
	.brand svg {
		color: var(--color-gold);
		flex-shrink: 0;
	}
	.header-nav {
		display: flex;
		gap: var(--space-16);
		margin-left: auto;
	}
	.header-nav a {
		color: var(--color-muted);
		text-decoration: none;
		font-size: 0.9375rem;
	}
	.header-nav a:hover {
		color: var(--color-ink);
	}
	.hero {
		padding: var(--space-64) 0 var(--space-48);
		text-align: center;
	}
	.hero-inner {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-16);
	}
	.eyebrow {
		text-transform: uppercase;
		letter-spacing: 0.14em;
		font-size: 0.75rem;
		color: var(--color-accent);
		font-weight: 600;
		margin: 0;
	}
	.hero h1 {
		font: italic 600 clamp(2rem, 6vw, 3.5rem) / 1.12 var(--font-heading);
		margin: 0;
		max-width: 22ch;
	}
	.hero-copy {
		font-size: 1.0625rem;
		color: var(--color-muted);
		max-width: 52ch;
		margin: 0;
	}
	.hero-actions {
		display: flex;
		gap: var(--space-12);
		flex-wrap: wrap;
		justify-content: center;
		margin-top: var(--space-8);
	}
	.value-strip {
		border-block: 1px solid var(--color-border);
		background: var(--color-surface);
	}
	.value-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: var(--space-24);
		padding-block: var(--space-24);
	}
	.value-item {
		display: flex;
		gap: var(--space-12);
		align-items: flex-start;
	}
	.value-icon {
		font-size: 1.25rem;
		color: var(--color-gold);
		line-height: 1.4;
	}
	.value-item strong {
		display: block;
		font-size: 0.9375rem;
	}
	.value-item span:not(.value-icon) {
		display: block;
		font-size: 0.875rem;
		color: var(--color-muted);
	}
	.catalog-section,
	.steps-section {
		padding: var(--space-48) 0;
	}
	.section-heading {
		margin-bottom: var(--space-32);
		max-width: 60ch;
	}
	.section-heading h2 {
		font: 600 clamp(1.5rem, 4vw, 2.25rem) / 1.2 var(--font-heading);
		margin: var(--space-8) 0;
	}
	.section-copy {
		color: var(--color-muted);
		margin: 0;
	}
	.filter-bar {
		display: flex;
		gap: var(--space-8);
		overflow-x: auto;
		padding-bottom: var(--space-4);
		margin-bottom: var(--space-24);
		scrollbar-width: none;
	}
	.filter-bar::-webkit-scrollbar {
		display: none;
	}
	.filter-bar button {
		flex-shrink: 0;
		padding: 8px 14px;
		border-radius: 999px;
		border: 1px solid var(--color-border);
		background: var(--color-surface);
		font: 500 0.875rem var(--font-body);
		color: var(--color-muted);
		cursor: pointer;
		transition:
			border-color var(--transition-fast),
			color var(--transition-fast),
			background var(--transition-fast);
	}
	.filter-bar button:hover {
		border-color: var(--color-border-hover);
		color: var(--color-ink);
	}
	.filter-bar button.active {
		background: var(--color-ink);
		border-color: var(--color-ink);
		color: #fff;
	}
	.filter-bar button:focus-visible {
		outline: var(--focus-ring);
		outline-offset: 2px;
	}
	.theme-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
				justify-content: center;
		gap: var(--space-24);
	}
	.theme-card {
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		overflow: hidden;
		display: flex;
		flex-direction: column;
	}
	.theme-preview {
		position: relative;
		aspect-ratio: 4 / 3;
		background: #efe7dc;
		overflow: hidden;
	}
	.theme-preview img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.theme-badge {
		position: absolute;
		top: var(--space-12);
		left: var(--space-12);
		background: var(--color-accent);
		color: #fff;
		font: 600 0.6875rem var(--font-body);
		padding: 4px 8px;
		border-radius: 4px;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.theme-body {
		padding: var(--space-24);
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		flex: 1;
	}
	.theme-category {
		margin: 0;
		font-size: 0.75rem;
		text-transform: uppercase;
		letter-spacing: 0.1em;
		color: var(--color-accent);
		font-weight: 600;
	}
	.theme-body h3 {
		font: 600 1.25rem var(--font-heading);
		margin: 0;
	}
	.theme-version {
		margin: 0 0 var(--space-16);
		font-size: 0.875rem;
		color: var(--color-muted);
		flex: 1;
	}
	.empty-catalog {
		color: var(--color-muted);
		padding: var(--space-32);
		text-align: center;
		border: 1px dashed var(--color-border);
		border-radius: var(--radius-lg);
	}
	.steps-grid {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: var(--space-24);
		margin: 0;
		padding: 0;
	}
	.step-card {
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		padding: var(--space-24);
	}
	.step-number {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 36px;
		height: 36px;
		border-radius: 50%;
		background: var(--color-accent);
		color: #fff;
		font: 700 1rem var(--font-heading);
		margin-bottom: var(--space-16);
	}
	.step-card h3 {
		font: 600 1.125rem var(--font-heading);
		margin: 0 0 var(--space-8);
	}
	.step-card p {
		margin: 0;
		color: var(--color-muted);
		font-size: 0.9375rem;
	}
	.closing-cta {
		padding: var(--space-48) 0;
	}
	.closing-inner {
		text-align: center;
		background: #564438;
		color: #f7eee6;
		border-radius: var(--radius-lg);
		padding: var(--space-64) var(--space-24);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-16);
	}
	.closing-inner h2 {
		font: italic 600 clamp(1.5rem, 4vw, 2rem) var(--font-heading);
		margin: 0;
	}
	.closing-inner p {
		margin: 0;
		color: #d8c7b4;
		max-width: 48ch;
	}
	.site-footer {
		margin-top: auto;
		border-top: 1px solid var(--color-border);
	}
	.footer-inner {
		display: flex;
		justify-content: space-between;
		gap: var(--space-16);
		flex-wrap: wrap;
		padding-block: var(--space-24);
		font-size: 0.875rem;
		color: var(--color-muted);
	}
	@media (max-width: 768px) {
		.value-grid,
		.steps-grid {
			grid-template-columns: 1fr;
		}
		.header-nav {
			display: none;
		}
	}
	@media (max-width: 480px) {
		.header-inner {
			gap: var(--space-8);
		}
		.header-inner :global(.btn) {
			padding: 8px 12px;
			font-size: 0.875rem;
		}
		.hero {
			padding-top: var(--space-48);
		}
		.hero-actions {
			flex-direction: column;
			width: 100%;
		}
		.hero-actions :global(.btn) {
			width: 100%;
		}
		.theme-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
