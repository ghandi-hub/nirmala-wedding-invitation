<script lang="ts">
  let { role, targetId = '', position = 0, label, audio = false, existing }: {
    role: 'cover' | 'profile' | 'story' | 'gallery' | 'audio' | 'social';
    targetId?: string; position?: number; label: string; audio?: boolean; existing?: { id: string; src: string };
  } = $props();
</script>

{#if existing}
  <div class="grid gap-2">
    {#if audio}
      <audio controls src={existing.src} aria-label="Musik latar tersimpan"></audio>
    {:else}
      <img src={existing.src} alt={label} class="w-full max-w-xs max-h-48 object-cover rounded-box" />
    {/if}
    <form method="POST" action="?/detach_media">
      <input type="hidden" name="mediaId" value={existing.id} />
      <button class="btn btn-ghost btn-sm" type="submit">Hapus media</button>
    </form>
  </div>
{/if}
<form method="POST" action="?/upload" enctype="multipart/form-data" class="grid gap-3">
  <input type="hidden" name="role" value={role} />
  <input type="hidden" name="targetId" value={targetId} />
  <input type="hidden" name="position" value={position} />
  <label class="form-control">
    <span class="label-text py-1">{label}</span>
    <input type="file" name="file" required class="file-input file-input-bordered w-full"
      accept={audio ? 'audio/mpeg,audio/ogg,audio/wav' : 'image/jpeg,image/png,image/webp'} />
  </label>
  <label class="form-control">
    <span class="label-text py-1">Keterangan (opsional)</span>
    <input name="altText" maxlength="240" class="input input-bordered w-full" />
  </label>
  <div><button class="btn btn-outline btn-sm" type="submit">Unggah</button></div>
</form>
