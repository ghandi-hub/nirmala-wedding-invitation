<script lang="ts">
  import type { Snippet } from 'svelte';
  let { title, description, padding = 'md', children }: {
    title?: string;
    description?: string;
    padding?: 'none' | 'sm' | 'md' | 'lg';
    children: Snippet;
  } = $props();

  const paddingClass = $derived({
    none: 'p-0',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8'
  }[padding]);
</script>

<section class="card bg-base-100 border border-base-300 shadow-sm min-w-0">
  <div class="card-body {paddingClass} gap-3 min-w-0">
    {#if title || description}
      <header class="space-y-1">
        {#if title}<h2 class="card-title text-lg text-base-content">{title}</h2>{/if}
        {#if description}<p class="text-sm text-base-content/70">{description}</p>{/if}
      </header>
    {/if}
    {@render children()}
  </div>
</section>