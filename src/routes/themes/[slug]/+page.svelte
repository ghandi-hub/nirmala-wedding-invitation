<script lang="ts">
  import type { PageProps } from './$types';
  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>{data.invitation.title} · Pratinjau {data.displayName}</title>
  <meta name="robots" content="noindex" />
  {#if data.previewAsset}<link rel="preload" href={data.previewAsset} as="image" />{/if}
</svelte:head>

{#key data.themeSlug + data.invitation.guestDisplayName}
  <data.Renderer invitation={data.invitation} settings={data.settings} mode="demo" />
{/key}

<style>:global(body) { margin: 0 }</style>
