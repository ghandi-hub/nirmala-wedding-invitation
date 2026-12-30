<script lang="ts">
  import type { Snippet } from 'svelte';
  let { open = false, title, onclose, children }: {
    open?: boolean;
    title: string;
    onclose?: () => void;
    children: Snippet;
  } = $props();
</script>

{#if open}
  <div class="dialog-backdrop" role="presentation" onclick={onclose} onkeydown={(event) => { if (event.key === 'Escape') onclose?.(); }}>
    <div class="dialog" role="dialog" aria-modal="true" aria-label={title} tabindex="-1" onclick={(e) => e.stopPropagation()} onkeydown={(e) => e.stopPropagation()}>
      <header>
        <h2>{title}</h2>
        {#if onclose}<button class="close" onclick={onclose} aria-label="Tutup dialog">×</button>{/if}
      </header>
      {@render children()}
    </div>
  </div>
{/if}

<style>
  .dialog-backdrop {
    position: fixed; inset: 0; background: rgba(62, 52, 43, 0.45);
    display: flex; align-items: center; justify-content: center; padding: var(--space-16);
    z-index: 100;
  }
  .dialog {
    background: var(--color-surface); border: 1px solid var(--color-border);
    border-radius: var(--radius-lg); box-shadow: var(--shadow-md);
    max-width: 480px; width: 100%; padding: var(--space-24);
  }
  header { display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-16); }
  h2 { font: 600 1.25rem/1.3 var(--font-heading); margin: 0; }
  .close { background: none; border: 0; font-size: 1.5rem; cursor: pointer; color: var(--color-muted); padding: 0; line-height: 1; }
  .close:focus-visible { outline: var(--focus-ring); outline-offset: 2px; border-radius: 2px; }
</style>
