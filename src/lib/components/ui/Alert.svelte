<script lang="ts">
  let { tone = 'info', children }: {
    tone?: 'info' | 'success' | 'warning' | 'danger';
    children: import('svelte').Snippet;
  } = $props();
</script>

<div class="alert {tone}" role={tone === 'danger' ? 'alert' : 'status'} aria-live="polite">{@render children()}</div>

<style>
  .alert { padding: var(--space-12) var(--space-16); border-radius: var(--radius-sm); border: 1px solid; margin: var(--space-16) 0; font-size: 0.9375rem; }
  .info { background: #F3EDE5; border-color: var(--color-border); color: var(--color-ink); }
  .success { background: var(--color-green-light); border-color: #C6DFD0; color: var(--color-green); }
  .warning { background: #FFF4D6; border-color: #EAD5A0; color: #7A5B00; }
  .danger { background: var(--color-danger-light); border-color: #E8C2C2; color: var(--color-danger); }
</style>
