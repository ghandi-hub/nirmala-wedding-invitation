<script lang="ts">
	import '$lib/styles/app.css';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import Button from '$lib/components/ui/Button.svelte';
	import Alert from '$lib/components/ui/Alert.svelte';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Masuk dashboard · Kembang Undangan</title>
</svelte:head>

<main class="ui-app min-h-svh bg-base-200 flex items-center justify-center p-4">
	<div class="card bg-base-100 border border-base-300 shadow-sm w-full max-w-sm">
		<div class="card-body p-8 gap-5">
			<header class="space-y-1">
				<p class="section-eyebrow text-primary">Wedding Invitation Studio</p>
				<h1 class="text-2xl font-bold font-display italic">Masuk dashboard</h1>
			</header>

			{#if form?.message}
				<Alert tone="danger">{form.message}</Alert>
			{/if}

			<form method="POST" class="space-y-4">
				<div class="form-control w-full">
					<label class="label" for="login-email"><span class="label-text">Email</span></label>
					<input id="login-email" name="email" type="email" autocomplete="username" required class="input input-bordered w-full" />
				</div>

				<div class="form-control w-full">
					<label class="label" for="login-password"><span class="label-text">Kata sandi</span></label>
					<input id="login-password" name="password" type="password" autocomplete="current-password" minlength="8" required class="input input-bordered w-full" />
				</div>

				<Button type="submit" variant="primary" class="w-full">Masuk</Button>
			</form>

			<p class="text-center text-sm text-base-content/60">
				<a href={resolve('/')} class="link link-hover">Kembali ke katalog</a>
			</p>
		</div>
	</div>
</main>
