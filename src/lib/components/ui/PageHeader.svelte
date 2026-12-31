<script lang="ts">
  import type { Snippet } from 'svelte';
  let { title, description, action }: {
    title: string;
    description?: string;
    action?: Snippet;
  } = $props();
</script>

<header class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
  <div class="space-y-1 min-w-0">
    <h1 class="text-3xl font-bold font-display">{title}</h1>
    {#if description}<p class="text-base-content/70 max-w-2xl">{description}</p>{/if}
  </div>
  {#if action}
    <div class="flex gap-2 flex-wrap shrink-0">{@render action()}</div>
  {/if}
</header>