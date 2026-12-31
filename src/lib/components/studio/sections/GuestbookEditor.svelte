<script lang="ts">
	import type { GuestbookSettings } from '$lib/domain/studio-content';

	let { guestbook = $bindable() }: { guestbook: GuestbookSettings } = $props();
</script>

<div class="space-y-6">
	<div class="creator-border creator-shadow-sm flex items-center justify-between bg-base-100 p-5">
		<div>
			<span class="block text-sm font-bold tracking-wider uppercase">Aktifkan Buku Tamu & Doa</span>
			<span class="text-xs text-base-content/65"
				>Tamu dapat mengirimkan pesan selamat dan doa restu secara publik.</span
			>
		</div>
		<label class="relative inline-flex cursor-pointer items-center">
			<input type="checkbox" bind:checked={guestbook.enabled} class="peer sr-only" />
			<div
				class="peer h-6 w-12 rounded-full border-2 border-base-300 bg-base-300 peer-checked:bg-primary peer-focus:outline-hidden after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:border-2 after:border-base-300 after:bg-base-100 after:transition-all after:content-[''] peer-checked:after:translate-x-full peer-checked:after:border-base-300"
			></div>
		</label>
	</div>
</div>
