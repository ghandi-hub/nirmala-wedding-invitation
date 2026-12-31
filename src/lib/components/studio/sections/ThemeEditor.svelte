<script lang="ts">
  import { Check } from '@lucide/svelte';
  import type { InvitationContent } from '$lib/domain/studio-content';
  let { theme = $bindable(), content }: { theme: string; content: InvitationContent } = $props();
</script>
<div class="space-y-5">
  <div><h3 class="text-sm font-bold">Pilih tampilan undangan</h3>
    <p class="mt-2 text-xs leading-relaxed text-base-content/65">Lihat header tema dengan isi undangan kalian. Pilih tema untuk melihat tampilan lengkapnya di pratinjau.</p></div>
  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
    <button type="button" aria-pressed={theme === 'art-sunda'} onclick={() => theme = 'art-sunda'} class="theme-option">
      <div class="theme-header" style:background-image="url('/themes/art-sunda/cover.webp')">
        <span>{content.couple.partner1.name || 'Mempelai 1'} &amp; {content.couple.partner2.name || 'Mempelai 2'}</span>
      </div>
      <span class="caption">Art Sunda {#if theme === 'art-sunda'}<Check size={16} aria-label="Terpilih" />{/if}</span>
    </button>
  </div>
</div>
<style>
  .theme-option { display:block; min-width:0; border:1px solid var(--color-base-300); border-radius:var(--radius-box); overflow:hidden; background:var(--color-base-100); text-align:left; }
  .theme-option[aria-pressed='true'] { border-color:var(--color-primary); }
  .theme-header { min-height:120px; background-size:cover; background-position:center; display:grid; place-items:center; color:var(--color-base-content); font-family:var(--font-display); font-size:18px; }
  .caption { display:flex; align-items:center; justify-content:space-between; padding:14px 12px; font-size:14px; font-weight:600; background:var(--color-base-200); }
</style>
