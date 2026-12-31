<script lang="ts">
  let { tone = 'info', children }: {
    tone?: 'info' | 'success' | 'warning' | 'danger';
    children: import('svelte').Snippet;
  } = $props();

  const toneClass = $derived({
    info: 'alert-info',
    success: 'alert-success',
    warning: 'alert-warning',
    danger: 'alert-error'
  }[tone]);
</script>

<div class="alert {toneClass} alert-soft text-sm" role={tone === 'danger' ? 'alert' : 'status'} aria-live="polite">
  {@render children()}
</div>