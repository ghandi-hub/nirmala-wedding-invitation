<script lang="ts">
  import type { Snippet } from 'svelte';
  let { variant = 'primary', href, type = 'button', disabled = false, onclick, children, formaction, ...rest }: {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    href?: string;
    type?: 'button' | 'submit';
    disabled?: boolean;
    onclick?: (e: MouseEvent) => void;
    formaction?: string;
    children: Snippet;
    [key: string]: unknown;
  } = $props();
</script>

{#if href}
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
  <a class="btn {variant}" href={href} {...rest}>{@render children()}</a>
{:else}
  <button class="btn {variant}" {type} {disabled} {onclick} {formaction} {...rest}>{@render children()}</button>
{/if}

<style>
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: var(--space-8);
    box-sizing: border-box;
    font: 500 0.9375rem/1.2 var(--font-body);
    padding: 10px 16px;
    border-radius: var(--radius-sm);
    border: 1px solid transparent;
    cursor: pointer;
    text-decoration: none;
    transition: background var(--transition-fast), border-color var(--transition-fast), color var(--transition-fast);
    white-space: nowrap;
  }
  .btn:focus-visible { outline: var(--focus-ring); outline-offset: 2px; }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .primary { background: var(--color-accent); color: #fff; border-color: var(--color-accent); }
  .primary:hover:not(:disabled) { background: var(--color-accent-hover); border-color: var(--color-accent-hover); }
  .secondary { background: var(--color-surface); color: var(--color-ink); border-color: var(--color-border); }
  .secondary:hover:not(:disabled) { border-color: var(--color-border-hover); background: var(--color-background); }
  .ghost { background: transparent; color: var(--color-ink); border-color: transparent; }
  .ghost:hover:not(:disabled) { background: rgba(62, 52, 43, 0.06); }
  .danger { background: var(--color-danger); color: #fff; border-color: var(--color-danger); }
  .danger:hover:not(:disabled) { filter: brightness(0.94); }
</style>
