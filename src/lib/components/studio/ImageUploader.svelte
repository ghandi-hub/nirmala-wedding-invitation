<script lang="ts">
  import { Upload, Loader2 } from '@lucide/svelte';
  import { getContext } from 'svelte';
  import { deserialize } from '$app/forms';
  import type { ImageSlot, StudioUploads } from './context';
  import type { StoryContent } from '$lib/domain/studio-content';
  let { currentUrl, slot, story, label = 'Upload Foto', aspectRatio = 'aspect-square', onUploadSuccess, onRemove }: {
    slot: ImageSlot;
    story?: StoryContent;
    currentUrl?: string | null; currentMediaId?: string | null; label?: string; aspectRatio?: string;
    onUploadSuccess: (url: string, id?: string) => void; onRemove?: () => void;
  } = $props();
  const uploads = getContext<StudioUploads>('studio-uploads');
  let fileInput = $state<HTMLInputElement>();
  let uploading = $state(false);
  let errorMsg = $state('');
  let notice = $state('');
  async function handleFileChange(event: Event) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    if (!file || uploads.busy) return;
    const form = new FormData(); form.set('file', file); form.set('slot', slot); form.set('revision', String(uploads.getRevision()));
    if (slot === 'story' && story) form.set('story', JSON.stringify({ id: story.id, title: story.title, body: story.body, occurredOn: story.occurredOn }));
    uploading = true; uploads.change(1); errorMsg = ''; notice = '';
    try {
      const response = await fetch('?/image_asset', { method: 'POST', body: form, headers: { 'x-sveltekit-action': 'true' } });
      const result = deserialize(await response.text());
      if (result.type === 'failure') throw Error(String(result.data?.message ?? 'Foto gagal disimpan.'));
      if (result.type !== 'success' || !result.data?.id || !result.data?.url || !Number.isInteger(result.data?.revision)) throw Error('Foto gagal disimpan.');
      uploads.imageSaved(Number(result.data.revision));
      onUploadSuccess(String(result.data.url), String(result.data.id));
      notice = 'Foto tersimpan otomatis.';
    } catch (error) { errorMsg = error instanceof Error ? error.message : 'Foto gagal diunggah.'; }
    finally { uploading = false; uploads.change(-1); if (fileInput) fileInput.value = ''; }
  }
</script>

<div class="space-y-2">
  <span class="block text-xs font-bold tracking-wider text-base-content uppercase">{label}</span>
  {#if currentUrl}
    <div class="group creator-border relative overflow-hidden bg-base-100 {aspectRatio} creator-shadow-sm max-w-xs">
      <img src={currentUrl} alt="Preview" class="h-full w-full object-cover" />
      <div class="absolute inset-0 flex items-center justify-center gap-3 bg-neutral/60 opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
        <button type="button" disabled={uploads.busy} onclick={() => fileInput?.click()} class="creator-border creator-shadow-sm cursor-pointer bg-primary px-3 py-1.5 text-xs font-bold uppercase">Ganti</button>
        {#if onRemove}<button type="button" disabled={uploads.busy} onclick={onRemove} class="creator-border creator-shadow-sm cursor-pointer bg-red-500 px-3 py-1.5 text-xs font-bold text-white uppercase">Hapus</button>{/if}
      </div>
    </div>
  {:else}
    <button type="button" onclick={() => fileInput?.click()} disabled={uploads.busy}
      class="flex max-w-xs cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-base-300 bg-base-100 p-6 text-center hover:bg-base-200">
      {#if uploading}<Loader2 class="h-6 w-6 animate-spin" /><span class="text-xs font-bold">Mengupload...</span>
      {:else}<Upload class="h-6 w-6" /><span class="text-xs font-bold">Klik untuk upload foto</span>
        <span class="text-[10px] text-base-content/65">JPG, PNG, WebP (maks. 8MB)</span>{/if}
    </button>
  {/if}
  {#if errorMsg}<p role="alert" class="text-xs font-bold text-red-600">{errorMsg}</p>{/if}
  {#if notice}<p role="status" class="text-xs text-success">{notice} Perubahan lain tetap perlu disimpan.</p>{/if}
  <input bind:this={fileInput} type="file" disabled={uploads.busy} accept="image/jpeg,image/png,image/webp" onchange={handleFileChange} class="hidden" />
</div>
