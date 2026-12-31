<script lang="ts">
  import type { InvitationStatus } from '$lib/domain/studio-content';
  import { Check, Loader2, AlertCircle } from '@lucide/svelte';
  import { onDestroy } from 'svelte';

  let { invitationId, slug = $bindable(), status = $bindable(), onSave, onPublishToggle }: {
    invitationId: string;
    slug: string;
    status: InvitationStatus;
    onSave: () => Promise<void>;
    onPublishToggle: () => Promise<void>;
  } = $props();

  let slugChecking = $state(false);
  let slugAvailable = $state<boolean | null>(null);
  let publishing = $state(false);
  let publishError = $state('');
  let checkTimeout: ReturnType<typeof setTimeout> | undefined;
  let checkVersion = 0;
  onDestroy(() => { clearTimeout(checkTimeout); checkVersion++; });

  function handleSlugInput(event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    const raw = target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-+/, '').slice(0, 60);
    slug = raw;
    target.value = raw;
    slugAvailable = null;
    slugChecking = false;
    clearTimeout(checkTimeout);
    const version = ++checkVersion;
    if (!raw) return;
    slugChecking = true;
    checkTimeout = setTimeout(async () => {
      try {
        const response = await fetch('/dashboard/invitations/' + invitationId + '/check-slug?slug=' + encodeURIComponent(raw));
        if (!response.ok) throw Error();
        const data = await response.json();
        if (version === checkVersion) slugAvailable = data.available;
      } catch {
        if (version === checkVersion) slugAvailable = null;
      } finally {
        if (version === checkVersion) slugChecking = false;
      }
    }, 400);
  }

  async function handleToggle() {
    publishing = true;
    publishError = '';
    try {
      await onSave();
      await onPublishToggle();
    } catch (error) {
      publishError = error instanceof Error ? error.message : 'Gagal mengubah status publikasi.';
    } finally { publishing = false; }
  }
</script>

<div class="space-y-6">
  <div class="creator-border creator-shadow-sm space-y-3 bg-base-100 p-5">
    <label for="pub-slug" class="block text-sm font-semibold">Custom URL link</label>
    <div class="flex items-center">
      <span class="border-y border-l border-base-300 bg-base-200 px-3 py-2.5 font-mono text-xs text-base-content/65 select-none">/invitation/</span>
      <input id="pub-slug" type="text" value={slug} oninput={handleSlugInput} placeholder="nama-kalian"
        class="creator-border min-w-0 w-full bg-base-100 px-3 py-2.5 font-mono text-sm focus:outline-hidden" />
    </div>
    {#if slugChecking}
      <p class="flex items-center gap-2 text-xs text-base-content/65"><Loader2 size={14} class="animate-spin" /> Memeriksa URL...</p>
    {:else if slugAvailable === true}
      <p class="flex items-center gap-2 text-xs text-success"><Check size={14} /> URL tersedia</p>
    {:else if slugAvailable === false}
      <p class="flex items-center gap-2 text-xs text-error"><AlertCircle size={14} /> URL sudah digunakan</p>
    {/if}
  </div>

  <div class="creator-border creator-shadow-sm space-y-4 bg-base-100 p-5">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p class="text-xs text-base-content/65">Status undangan</p>
        <p class={['mt-1 font-semibold', { 'text-success': status === 'published' }]}>
          {status === 'published' ? 'Terpublikasi' : status === 'unpublished' ? 'Publikasi ditarik' : 'Draft'}
        </p>
      </div>
      <button type="button" class="btn {status === 'published' ? 'btn-outline' : 'btn-primary'}"
        disabled={publishing || (status !== 'published' && (slugAvailable === false || !slug))} onclick={handleToggle}>
        {#if publishing}<Loader2 size={16} class="animate-spin" /> Memproses...
        {:else if status === 'published'}Tarik publikasi
        {:else}Publikasikan{/if}
      </button>
    </div>
    {#if publishError}<p role="alert" class="text-sm text-error">{publishError}</p>{/if}
  </div>
</div>
