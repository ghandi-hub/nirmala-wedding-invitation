<script lang="ts">
  import { Plus, Trash2, ArrowUp, ArrowDown } from '@lucide/svelte';
  import type { StoryContent } from '$lib/domain/studio-content';
  import ImageUploader from '../ImageUploader.svelte';

  let { stories = $bindable() }: { stories: StoryContent[] } = $props();

  function addStory() {
    if (stories.length < 100) stories = [...stories, { id: crypto.randomUUID(), title: '', body: '', occurredOn: '' }];
  }
  function moveStory(index: number, direction: number) {
    const target = index + direction;
    if (target < 0 || target >= stories.length) return;
    const next = [...stories];
    [next[index], next[target]] = [next[target]!, next[index]!];
    stories = next;
  }
</script>

<div class="space-y-5">
  {#each stories as story, index (story.id)}
    <section class="creator-border creator-shadow-sm space-y-4 bg-base-100 p-4" aria-label={'Cerita ' + (index + 1)}>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="font-bold">Cerita {index + 1}</h3>
        <div class="flex gap-2">
          <button type="button" class="btn btn-sm btn-ghost" disabled={index === 0} aria-label="Pindah ke atas" onclick={() => moveStory(index, -1)}><ArrowUp size={16} /></button>
          <button type="button" class="btn btn-sm btn-ghost" disabled={index === stories.length - 1} aria-label="Pindah ke bawah" onclick={() => moveStory(index, 1)}><ArrowDown size={16} /></button>
          <button type="button" class="btn btn-sm btn-ghost text-error" aria-label="Hapus cerita" onclick={() => stories = stories.filter((_, i) => i !== index)}><Trash2 size={16} /></button>
        </div>
      </div>
      <div>
        <label for={'story-title-' + story.id} class="mb-1 block text-sm font-medium">Judul cerita</label>
        <input id={'story-title-' + story.id} type="text" bind:value={story.title} maxlength="240" placeholder="Pertama bertemu" class="input w-full" />
      </div>
      <div>
        <label for={'story-date-' + story.id} class="mb-1 block text-sm font-medium">Tanggal (opsional)</label>
        <input id={'story-date-' + story.id} type="date" bind:value={story.occurredOn} class="input w-full" />
      </div>
      <div>
        <label for={'story-body-' + story.id} class="mb-1 block text-sm font-medium">Isi cerita</label>
        <textarea id={'story-body-' + story.id} bind:value={story.body} maxlength="10000" rows="5" placeholder="Ceritakan momen ini..." class="textarea w-full"></textarea>
      </div>
      <ImageUploader slot="story" {story} label="Foto cerita (opsional)" currentUrl={story.photoUrl}
        onUploadSuccess={(url, id) => { story.photoUrl = url; story.photoMediaId = id; }}
        onRemove={() => { story.photoUrl = null; story.photoMediaId = null; }} />
    </section>
  {/each}
  <button type="button" class="btn btn-outline" disabled={stories.length >= 100} onclick={addStory}><Plus size={16} /> Tambah cerita</button>
</div>
