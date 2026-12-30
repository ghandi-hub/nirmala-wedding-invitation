<script lang="ts">
  import type { Snippet } from 'svelte';
  let { title, description, padding = 'md', children }: {
    title?: string;
    description?: string;
    padding?: 'sm' | 'md' | 'lg';
    children: Snippet;
  } = $props();
</script>

<section class="card {padding}">
  {#if title || description}
    <header>
      {#if title}<h2>{title}</h2>{/if}
      {#if description}<p class="description">{description}</p>{/if}
    </header>
  {/if}
  {@render children()}
</section>

<style>
  .card { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); }
  .card.sm { padding: var(--space-16); }
  .card.md { padding: var(--space-24); }
  .card.lg { padding: var(--space-32); }
  header { margin-bottom: var(--space-16); }
  h2 { font: 600 1.25rem/1.3 var(--font-heading); margin: 0 0 var(--space-4); color: var(--color-ink); }
  .description { margin: 0; color: var(--color-muted); font-size: 0.9375rem; }
</style>
