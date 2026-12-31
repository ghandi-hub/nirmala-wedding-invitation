<script lang="ts">
	import type { GalleryItem } from '$lib/domain/studio-content';
	import ImageUploader from '$lib/components/studio/ImageUploader.svelte';
	import { Trash2, ArrowUp, ArrowDown, GripVertical } from '@lucide/svelte';

	let { gallery = $bindable() }: { gallery: GalleryItem[] } = $props();
	let dragging = $state<string | null>(null);
	let announcement = $state('');

	function setOrder(items: GalleryItem[]) {
		gallery = items.map((item, index) => ({ ...item, sortOrder: index + 1 }));
	}

	function moveImage(from: number, to: number) {
		if (from === to || from < 0 || to < 0 || from >= gallery.length || to >= gallery.length) return;
		const items = [...gallery];
		const [item] = items.splice(from, 1);
		if (!item) return;
		items.splice(to, 0, item);
		setOrder(items);
		announcement = 'Foto dipindahkan ke urutan ' + (to + 1) + '.';
	}

	function dropImage(event: DragEvent, target: string) {
		if (!dragging) return;
		event.preventDefault();
		moveImage(gallery.findIndex(item => item.mediaId === dragging), gallery.findIndex(item => item.mediaId === target));
		dragging = null;
	}

	function handleAddImage(url: string, id?: string) {
		gallery = [
			...gallery,
			{
				mediaId: id || `gal-${Date.now()}`,
				url,
				sortOrder: gallery.length + 1,
				caption: ''
			}
		];
	}

	function removeImage(index: number) {
		setOrder(gallery.filter((_, i) => i !== index));
	}
</script>

<div class="space-y-6">
	<div class="creator-border creator-shadow-sm bg-base-100 p-5">
		<span class="mb-3 block text-xs font-bold tracking-wider uppercase">
			Tambah Foto ke Galeri
		</span>
		<ImageUploader slot="gallery" label="" onUploadSuccess={handleAddImage} />
	</div>

	<div class="space-y-4">
		<span class="block text-xs font-bold tracking-wider uppercase">
			Foto di Galeri ({gallery.length})
		</span>

		{#if gallery.length === 0}
			<div class="border-2 border-dashed border-base-300 p-6 text-center text-xs text-base-content/65">
				Belum ada foto di galeri. Upload foto pertama Anda di atas.
			</div>
		{:else}
			{#if gallery.length > 1}
				<p class="text-sm text-base-content/70">Geser pegangan foto atau gunakan tombol naik dan turun untuk mengatur urutan.</p>
			{/if}
			<p class="sr-only" role="status">{announcement}</p>
			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
				{#each gallery as item, index (item.mediaId)}
					<!-- Drop target also has keyboard-accessible move buttons. -->
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<div class="creator-border creator-shadow-sm space-y-2 bg-base-100 p-3"
						ondragover={(event) => { if (dragging) event.preventDefault(); }}
						ondrop={(event) => dropImage(event, item.mediaId)}>
						<div class="flex items-center justify-between gap-2">
							<span class="text-sm font-semibold">Foto {index + 1}</span>
							<button type="button" class="btn btn-ghost btn-xs cursor-grab" draggable={gallery.length > 1}
								aria-label={'Geser foto ' + (index + 1)}
								ondragstart={(event) => { dragging = item.mediaId; event.dataTransfer?.setData('text/plain', item.mediaId); }}
								ondragend={() => dragging = null}
								onkeydown={(event) => {
									if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
										event.preventDefault(); moveImage(index, index + (event.key === 'ArrowUp' ? -1 : 1));
									}
								}}>
								<GripVertical size={16} />
							</button>
						</div>
						<div class="creator-border relative aspect-4/3 overflow-hidden bg-base-200">
							<img src={item.url} alt={item.caption || 'Foto'} class="h-full w-full object-cover" />
							<button
								type="button"
								onclick={() => removeImage(index)}
								class="creator-border creator-shadow-sm absolute top-2 right-2 cursor-pointer bg-red-600 p-1.5 text-white hover:bg-red-700"
								title="Hapus foto"
							>
								<Trash2 class="h-3.5 w-3.5" />
							</button>
						</div>
						<input
							type="text"
							bind:value={item.caption}
							placeholder="Tuliskan keterangan foto (opsional)..."
							class="creator-border w-full bg-base-100 px-2.5 py-1.5 text-xs focus:outline-hidden"
						/>
						<div class="flex flex-wrap gap-2" aria-label={'Urutan foto ' + (index + 1)}>
							<button type="button" class="btn btn-outline btn-sm" disabled={index === 0}
								aria-label={'Naikkan foto ' + (index + 1)} onclick={() => moveImage(index, index - 1)}>
								<ArrowUp size={15} /> Naik
							</button>
							<button type="button" class="btn btn-outline btn-sm" disabled={index === gallery.length - 1}
								aria-label={'Turunkan foto ' + (index + 1)} onclick={() => moveImage(index, index + 1)}>
								<ArrowDown size={15} /> Turun
							</button>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>
