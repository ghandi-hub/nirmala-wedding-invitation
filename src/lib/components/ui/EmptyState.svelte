<script lang="ts">
  import type { Snippet } from 'svelte';
  let { title = 'Belum ada data', description, action }: {
    title?: string;
    description?: string;
    action?: Snippet;
  } = $props();
</script>

<section class="empty-state">
  <svg aria-hidden="true" width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5">
    <rect x="8" y="12" width="32" height="26" rx="4"/>
    <path d="M8 20h32M18 12v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>
  </svg>
  <h2>{title}</h2>
  {#if description}<p>{description}</p>{/if}
  {#if action}<div class="action">{@render action()}</div>{/if}
</section>

<style>
  .empty-state {
    display: flex; flex-direction: column; align-items: center; text-align: center; gap: var(--space-12);
    padding: var(--space-48) var(--space-24);
    background: var(--color-surface); border: 1px dashed var(--color-border); border-radius: var(--radius-lg);
    color: var(--color-muted);
  }
  svg { color: var(--color-gold); }
  h2 { font: 600 1.125rem/1.3 var(--font-heading); margin: 0; color: var(--color-ink); }
  p { margin: 0; font-size: 0.9375rem; max-width: 48ch; }
  .action { margin-top: var(--space-8); }
</style>
