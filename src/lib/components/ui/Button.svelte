<script lang="ts">
  import type { Snippet } from 'svelte';
  let { variant = 'primary', size = 'md', href, type = 'button', disabled = false, onclick, formaction, children, ...rest }: {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
    size?: 'xs' | 'sm' | 'md' | 'lg';
    href?: string;
    type?: 'button' | 'submit';
    disabled?: boolean;
    onclick?: (e: MouseEvent) => void;
    formaction?: string;
    children: Snippet;
    [key: string]: unknown;
  } = $props();

  const variantClass = $derived({
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    ghost: 'btn-ghost',
    danger: 'btn-error',
    outline: 'btn-outline'
  }[variant]);
  const sizeClass = $derived({
    xs: 'btn-xs',
    sm: 'btn-sm',
    md: '',
    lg: 'btn-lg'
  }[size]);
</script>

{#if href}
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
  <a class="btn {variantClass} {sizeClass}" {href} {...rest}>{@render children()}</a>
{:else}
  <button class="btn {variantClass} {sizeClass}" {type} {disabled} {onclick} {formaction} {...rest}>{@render children()}</button>
{/if}