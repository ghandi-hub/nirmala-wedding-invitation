<script lang="ts">
	import { page } from '$app/stores';
	import '$lib/styles/app.css';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const items = [
		{ href: '/dashboard', label: 'Ringkasan' },
		{ href: '/dashboard/invitations', label: 'Undangan' },
		{ href: '/dashboard/guests', label: 'Tamu' }
	];

	let mobileOpen = $state(false);
	const pathname = $derived($page.url.pathname);

	function isActive(href: string) {
		if (href === '/dashboard') return pathname === '/dashboard';
		return pathname === href || pathname.startsWith(href + '/');
	}
</script>

<svelte:head>
	<title>Dashboard &middot; Nirmala</title>
</svelte:head>

{#if /^\/dashboard\/invitations\/[^/]+$/.test(pathname)}
  <div class="ui-app">{@render children()}</div>
{:else}
<div class="ui-app drawer lg:drawer-open min-h-svh bg-base-200">
	<input
		id="dashboard-drawer"
		type="checkbox"
		class="drawer-toggle"
		bind:checked={mobileOpen}
		aria-label="Buka navigasi dashboard"
	/>

	<div class="drawer-content flex flex-col min-w-0">
		<header class="navbar bg-base-100 border-b border-base-300 lg:hidden sticky top-0 z-40 px-4 min-h-14">
			<div class="flex-none">
				<label
					for="dashboard-drawer"
					class="btn btn-ghost btn-square drawer-button"
					aria-label="Buka menu navigasi"
				>
					<svg aria-hidden="true" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
						<path stroke-linecap="round" d="M4 6h16M4 12h16M4 18h16" />
					</svg>
				</label>
			</div>
			<div class="flex-1 px-1">
				<span class="brand-wordmark text-base">Nirmala</span>
			</div>
			<div class="flex-none">
				<form method="POST" action="/logout">
					<button type="submit" class="btn btn-ghost btn-sm">Keluar</button>
				</form>
			</div>
		</header>

		<main class="flex-1 min-w-0">
			<div class="app-container py-6 sm:py-8">{@render children()}</div>
		</main>
	</div>

	<div class="drawer-side z-50">
		<label for="dashboard-drawer" aria-label="Tutup sidebar" class="drawer-overlay"></label>
		<aside class="min-h-full w-64 bg-base-100 border-r border-base-300 flex flex-col">
			<a
				href="/dashboard"
				class="flex items-center gap-2 px-5 pt-5 pb-3 text-base font-semibold font-display italic text-base-content"
			>
				<svg aria-hidden="true" viewBox="0 0 120 74" width="28" height="18" fill="none" stroke="currentColor" stroke-width="3" class="text-primary shrink-0">
					<path d="M60 69Q23 32 60 4Q97 32 60 69ZM60 69Q22 68 17 21Q55 22 60 69ZM60 69Q98 68 103 21Q65 22 60 69Z" />
				</svg>
				<span class="brand-wordmark">Nirmala</span>
			</a>
			<p class="px-5 pb-4 text-xs text-base-content/55 leading-snug">
				Ruang kerja pengelola undangan
			</p>

			<nav aria-label="Navigasi dashboard" class="px-3 flex-1 flex flex-col">
				<p class="px-3 pb-2 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-base-content/45">
					Menu
				</p>
				<ul class="menu gap-1.5 w-full p-0">
					{#each items as item (item.href)}
						<li>
							<a
								href={item.href}
								class="py-3 {isActive(item.href) ? 'active font-semibold' : 'text-base-content'}"
								aria-current={isActive(item.href) ? 'page' : undefined}
								onclick={() => (mobileOpen = false)}
							>
								{#if isActive(item.href)}
									<span class="w-1 h-5 rounded-full bg-primary shrink-0" aria-hidden="true"></span>
								{/if}
								{item.label}
							</a>
						</li>
					{/each}
				</ul>

				<div class="mt-auto mx-1 mb-4 rounded-box border border-base-300 bg-base-200/70 p-4">
					<p class="text-xs font-semibold text-base-content/80">Langkah berikutnya</p>
					<ol class="mt-2 space-y-1.5 text-xs text-base-content/60 list-decimal list-inside marker:text-primary">
						<li>Pilih undangan di menu Undangan</li>
						<li>Lengkapi konten lewat editor</li>
						<li>Terbitkan, lalu bagikan tautan tamu</li>
					</ol>
				</div>
			</nav>

			<div class="mt-auto p-3 border-t border-base-300 space-y-2">
				<p class="text-xs text-base-content/60 px-1 truncate" title={data.user?.email ?? ''}>
					{data.user?.email ?? 'Admin'}
				</p>
				<form method="POST" action="/logout">
					<button type="submit" class="btn btn-outline btn-sm w-full">Keluar</button>
				</form>
			</div>
		</aside>
	</div>
</div>

{/if}
