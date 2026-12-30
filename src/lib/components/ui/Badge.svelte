<script lang="ts">
  import type { Snippet } from 'svelte';
  let { tone = 'neutral', children }: {
    tone?: 'neutral' | 'success' | 'danger' | 'warning';
    children: Snippet;
  } = $props();
</script>

<span class="badge {tone}">{@render children()}</span>

<style>
  .badge {
    display: inline-flex; align-items: center; gap: var(--space-4);
    font: 500 0.75rem/1.2 var(--font-body);
    text-transform: uppercase; letter-spacing: 0.04em;
    padding: 4px 8px;
    border-radius: 4px;
  }
  .neutral { background: #EEE6DF; color: #6E5C4F; }
  .success { background: var(--color-green-light); color: var(--color-green); }
  .danger { background: var(--color-danger-light); color: var(--color-danger); }
  .warning { background: #FFF4D6; color: #7A5B00; }
</style>
