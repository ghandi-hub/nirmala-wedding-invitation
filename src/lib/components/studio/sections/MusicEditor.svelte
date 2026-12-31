<script lang="ts">
  import { Play, Pause, Music, CheckCircle2, VolumeX, Upload } from '@lucide/svelte';
  import { onDestroy } from 'svelte';
  import { getContext } from 'svelte';
  import { deserialize } from '$app/forms';
  import type { InvitationMusic } from '$lib/domain/studio-content';
  import type { StudioUploads } from '../context';
  let { music = $bindable(), tracks = $bindable() }: {
    music?: InvitationMusic; tracks: { id: string; name: string; url: string }[];
  } = $props();
  const uploads = getContext<StudioUploads>('studio-uploads');
  let playing = $state('');
  let player: HTMLAudioElement | undefined;
  let fileInput: HTMLInputElement;
  let error = $state('');
  function stop() { player?.pause(); player = undefined; playing = ''; }
  onDestroy(stop);
  async function toggle(id: string, url: string) {
    if (playing === id) { stop(); return; }
    stop(); player = new Audio(url);
    try { await player.play(); playing = id; player.onended = stop; }
    catch { error = 'Musik belum dapat diputar.'; stop(); }
  }
  async function upload(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0]; if (!file) return;
    error = ''; uploads.change(1);
    try {
      const body = new FormData(); body.set('file', file);
      const response = await fetch('?/asset', { method: 'POST', body, headers: { 'x-sveltekit-action': 'true' } });
      const result = deserialize(await response.text());
      if (result.type !== 'success' || !result.data?.id || !result.data?.url) throw Error();
      tracks = [...tracks, { id: String(result.data.id), url: String(result.data.url), name: file.name }];
    } catch { error = 'Musik gagal diunggah ke MinIO.'; }
    finally { uploads.change(-1); input.value = ''; }
  }
</script>
<div class="space-y-5">
  <div>
    <span class="mb-1 block text-xs font-bold tracking-wider uppercase">Musik Latar Undangan</span>
    <p class="text-xs text-base-content/65">Musik akan mengalun setelah tamu menekan tombol <strong>"Buka Undangan"</strong>.</p>
  </div>
  {#if music?.url}
    <div class="creator-border creator-shadow-sm flex items-center justify-between gap-4 bg-success/10 p-4 border-2 border-success">
      <div class="flex items-center gap-3">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success text-white"><Music class="h-5 w-5" /></div>
        <div><span class="block text-[10px] font-mono font-bold uppercase tracking-wider text-success">Musik Aktif</span>
          <p class="text-sm font-bold">{music.title || 'Musik Pernikahan'}</p></div>
      </div>
      <button type="button" onclick={() => { stop(); music = undefined; }} class="creator-border creator-shadow-sm flex items-center gap-1.5 bg-white px-3 py-1.5 text-xs font-bold text-red-700 uppercase"><VolumeX class="h-3.5 w-3.5" /> Tanpa Musik</button>
    </div>
  {:else}
    <div class="border border-dashed border-base-300 bg-base-100 p-4 text-center text-xs text-base-content/65">Belum ada musik latar yang dipilih. Pilih salah satu lagu di bawah ini.</div>
  {/if}
  <button type="button" class="creator-border creator-shadow-sm flex items-center gap-2 bg-primary px-4 py-2 text-xs font-bold uppercase" onclick={() => fileInput.click()}><Upload size={16} /> Upload Musik</button>
  <input type="file" class="hidden" bind:this={fileInput} accept="audio/mpeg,audio/ogg,audio/wav" onchange={upload} />
  {#if error}<p role="alert" class="text-red-700 text-xs">{error}</p>{/if}
  {#if !tracks.length}
    <div class="border border-dashed border-base-300 bg-base-100 p-6"><p class="text-sm font-semibold">Belum ada musik tersedia</p>
      <p class="mt-2 text-xs text-base-content/65">Undangan tetap dapat dibagikan tanpa musik. Unggah musik untuk menambah pilihan.</p></div>
  {:else}
    <div class="space-y-3">
      {#each tracks as track (track.id)}
        <div class="creator-border creator-shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-base-100 p-4">
          <div class="flex items-center gap-3">
            <button type="button" title={playing === track.id ? 'Hentikan pratinjau' : 'Putar pratinjau lagu'} onclick={() => toggle(track.id, track.url)}
              class="flex h-10 w-10 items-center justify-center rounded-full bg-neutral text-white">
              {#if playing === track.id}<Pause size={16} />{:else}<Play size={16} />{/if}
            </button>
            <div><p class="text-sm font-bold">{track.name}</p><span class="font-mono text-[10px] uppercase text-base-content/65">Musik</span></div>
          </div>
          {#if music?.musicId === track.id}
            <span class="inline-flex items-center gap-1.5 bg-success px-3 py-1.5 text-xs font-bold text-white uppercase"><CheckCircle2 size={14} /> Terpilih</span>
          {:else}
            <button type="button" class="creator-border creator-shadow-sm bg-primary px-4 py-1.5 text-xs font-bold uppercase" onclick={() => { stop(); music = { type: 'library', musicId: track.id, url: track.url, title: track.name }; }}>Pilih Lagu</button>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</div>
