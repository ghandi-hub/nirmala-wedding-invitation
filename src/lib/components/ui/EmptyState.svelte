<script lang="ts">
  import type { Snippet } from 'svelte';
  let { title = 'Belum ada data', description, action }: {
    title?: string;
    description?: string;
    action?: Snippet;
  } = $props();
</script>

<section class="hero bg-base-200 border border-dashed border-base-300 rounded-box">
  <div class="hero-content text-center p-8">
    <div class="max-w-md space-y-2">
      <svg aria-hidden="true" width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" class="mx-auto text-primary/60">
        <rect x="8" y="12" width="32" height="26" rx="4"/>
        <path d="M8 20h32M18 12v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>
      </svg>
      <h2 class="text-lg font-semibold">{title}</h2>
      {#if description}<p class="text-sm text-base-content/60">{description}</p>{/if}
      {#if action}<div class="pt-2">{@render action()}</div>{/if}
    </div>
  </div>
</section>