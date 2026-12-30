<script lang="ts">
  import type { Snippet } from 'svelte';
  let { title, description, action }: {
    title: string;
    description?: string;
    action?: Snippet;
  } = $props();
</script>

<header class="page-header">
  <div>
    <h1>{title}</h1>
    {#if description}<p class="description">{description}</p>{/if}
  </div>
  {#if action}
    <div class="actions">{@render action()}</div>
  {/if}
</header>

<style>
  .page-header {
    display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-16);
    margin-bottom: var(--space-32);
  }
  h1 {
    font: 600 clamp(1.75rem, 4vw, 2.25rem)/1.15 var(--font-heading);
    margin: 0; color: var(--color-ink);
  }
  .description { margin: var(--space-8) 0 0; color: var(--color-muted); font-size: 0.9375rem; max-width: 55ch; }
  .actions { display: flex; gap: var(--space-8); flex-wrap: wrap; flex-shrink: 0; }
  @media (max-width: 600px) {
    .page-header { flex-direction: column; align-items: stretch; gap: var(--space-12); }
    .actions { width: 100%; }
  }
</style>
