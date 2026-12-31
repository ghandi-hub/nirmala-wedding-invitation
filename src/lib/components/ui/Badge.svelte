<script lang="ts">
  import type { Snippet } from 'svelte';
  let { tone = 'neutral', class: className = '', children }: {
    tone?: 'neutral' | 'success' | 'danger' | 'warning' | 'info' | 'primary';
    class?: string;
    children: Snippet;
  } = $props();

  const toneClass = $derived({
    neutral: 'badge-ghost',
    success: 'badge-success',
    danger: 'badge-error',
    warning: 'badge-warning',
    info: 'badge-info',
    primary: 'badge-primary'
  }[tone]);
</script>

<span class="badge badge-lg {toneClass} font-medium gap-1 {className}">{@render children()}</span>