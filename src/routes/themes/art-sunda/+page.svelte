<script lang="ts">
  import Theme from '$lib/themes/art-sunda/Theme.svelte';
  import type { PageProps } from './$types';
  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>{data.invitation.title} • Pratinjau Art Sunda</title>
  <meta name="robots" content="noindex" />
  <link rel="preload" href="/themes/art-sunda/cover.webp" as="image" />
</svelte:head>

{#key data.invitation.guestDisplayName}
  <Theme {...data} mode="demo" />
{/key}

<style>:global(body) { margin: 0 }</style>
