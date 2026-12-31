<script lang="ts">
	import '$lib/styles/app.css';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import { ArrowLeft, Eye, EyeOff } from '@lucide/svelte';
	import Alert from '$lib/components/ui/Alert.svelte';

	let showPassword = $state(false);
	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Masuk dashboard · Nirmala</title>
</svelte:head>

<main class="ui-app login-page">
	<section class="login-card card bg-base-100" aria-labelledby="login-heading">
		<header>
			<svg aria-hidden="true" viewBox="0 0 120 74" width="52" height="32" fill="none" stroke="currentColor" stroke-width="3">
				<path d="M60 69Q23 32 60 4Q97 32 60 69ZM60 69Q22 68 17 21Q55 22 60 69ZM60 69Q98 68 103 21Q65 22 60 69Z"/>
			</svg>
			<h1 id="login-heading" class="font-display">Masuk ke <em>Nirmala</em></h1>
		</header>

		{#if form?.message || data.message}
			<Alert tone="danger">{form?.message || data.message}</Alert>
		{/if}

		<form method="POST" class="space-y-2">
			<button type="submit" name="provider" value="google" disabled={!data.googleEnabled}
				class="btn google-button w-full bg-white text-neutral border-base-300 gap-2" aria-describedby="google-help">
				<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
					<path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z"/>
					<path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.05-3.71 1.05a6.6 6.6 0 0 1-6.16-4.55H2.16v2.84A11 11 0 0 0 12 23Z"/>
					<path fill="#FBBC05" d="M5.84 14.08a6.6 6.6 0 0 1 0-4.16V7.08H2.16a11 11 0 0 0 0 9.84Z"/>
					<path fill="#EA4335" d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.56 10.56 0 0 0 12 1a11 11 0 0 0-9.84 6.08l3.68 2.84A6.6 6.6 0 0 1 12 5.37Z"/>
				</svg>
				Lanjutkan dengan Google
			</button>
			<p id="google-help" class="text-center text-sm text-base-content/75">
				{data.googleEnabled ? 'Baru di sini? Gunakan Google untuk mendaftar.' : 'Google belum tersedia. Gunakan email untuk masuk.'}
			</p>
		</form>
		<div class="divider my-0 text-xs text-base-content/60">atau gunakan email</div>

		<form method="POST" class="credentials">
			<div>
				<label for="login-email">Email</label>
				<input id="login-email" name="email" type="email" placeholder="nama@email.com" autocomplete="username" required class="input" />
			</div>
			<div>
				<label for="login-password">Kata sandi</label>
				<div class="password">
					<input id="login-password" name="password" type={showPassword ? 'text' : 'password'} placeholder="Masukkan kata sandi" autocomplete="current-password" minlength="8" required class="input" />
					<button type="button" aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'} onclick={() => showPassword = !showPassword}>
						{#if showPassword}<EyeOff size={18} />{:else}<Eye size={18} />{/if}
					</button>
				</div>
			</div>
			<button type="submit" class="btn btn-primary">Masuk</button>
		</form>
	</section>
	<a href={resolve('/')} class="login-back"><ArrowLeft size={16} /> Kembali ke beranda</a>
</main>

<style>
	.login-page {
		min-height: 100svh;
		display: grid;
		place-content: center;
		justify-items: center;
		grid-template-columns: minmax(0, 26rem);
		gap: 1rem;
		padding: 1.5rem 1rem;
		background: radial-gradient(ellipse at top, #fffaf4, #f5ecdf);
	}
	.login-card {
		width: 100%;
		padding: clamp(1.25rem, 5vw, 2.25rem);
		gap: 1.25rem;
		border-radius: 1.25rem;
		border: 1px solid var(--color-base-300);
		box-shadow: 0 12px 42px #5935140d;
	}
	header { text-align: center; }
	header svg { color: var(--color-primary); }
	h1 { margin: .5rem 0 .25rem; font-size: clamp(1.6rem, 6vw, 2rem); line-height: 1.25; }
	.btn, .input { width: 100%; min-height: 3rem; border-radius: .65rem; }
	.google-button { color: #362e28; border: 1px solid #d8cbbd; }
	.google-button:enabled:hover { background: #fbf5ef; border-color: #ae9480; }
	#google-help { margin: .6rem auto 0; font-size: .875rem; line-height: 1.45; text-wrap: balance; }
	.divider { margin: 0; }
	.credentials { display: grid; gap: 1rem; }
	label { display: block; margin-bottom: .4rem; font-size: .9rem; font-weight: 600; }
	.input { background: white; font-size: 1rem; border-color: #d8cbbd; }
	.input:focus { outline: 2px solid var(--color-primary); outline-offset: 1px; }
	.password { position: relative; }
	.password input { padding-right: 3rem; }
	.password button {
		position: absolute;
		inset: 0 0 0 auto;
		display: grid;
		place-items: center;
		width: 3rem;
		background: transparent;
		border: 0;
		color: #695748;
		cursor: pointer;
	}
	.btn-primary { margin-top: .35rem; font-size: 1rem; }
	.login-back { display: inline-flex; align-items: center; gap: .5rem; min-height: 44px; color: #655044; font-size: .9rem; text-decoration: none; }
	.login-back:hover { color: var(--color-primary); text-decoration: underline; }
</style>
