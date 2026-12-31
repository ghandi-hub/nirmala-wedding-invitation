<script lang="ts">
  import type { Snippet } from 'svelte';
  let { open = false, title, onclose, children, actions }: {
    open?: boolean;
    title: string;
    onclose?: () => void;
    children: Snippet;
    actions?: Snippet;
  } = $props();

  const titleId = $derived('dialog-title-' + Math.random().toString(36).slice(2, 8));
</script>

{#if open}
  <div
    class="modal modal-open modal-bottom sm:modal-middle"
    role="presentation"
    onclick={(event) => { if (event.target === event.currentTarget) onclose?.(); }}
    onkeydown={(event) => { if (event.key === 'Escape') onclose?.(); }}
  >
    <div
      class="modal-box max-w-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabindex="-1"
      onclick={(e) => e.stopPropagation()}
      onkeydown={(e) => e.stopPropagation()}
    >
      <header class="flex items-start justify-between gap-4 mb-4">
        <h2 id={titleId} class="text-lg font-semibold">{title}</h2>
        {#if onclose}
          <button
            type="button"
            class="btn btn-ghost btn-sm btn-circle shrink-0"
            onclick={onclose}
            aria-label="Tutup dialog"
          >×</button>
        {/if}
      </header>
      <div class="space-y-4">{@render children()}</div>
      {#if actions}
        <div class="modal-action">{@render actions()}</div>
      {/if}
    </div>
  </div>
{/if}