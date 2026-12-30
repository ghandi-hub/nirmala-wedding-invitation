<script lang="ts">
  import type { PageProps } from './$types';
  let {data}: PageProps = $props();
</script>

<svelte:head>
  <title>{data.invitation.title} · Undangan Pernikahan</title>
  <link rel="canonical" href={data.canonical} />
  <meta property="og:type" content="website" />
  <meta property="og:url" content={data.canonical} />
  <meta property="og:title" content={'Undangan Pernikahan ' + data.invitation.title} />
  {#if data.socialImage}<meta property="og:image" content={data.socialImage} />{/if}
</svelte:head>

{#key data.invitation}
  <data.Renderer invitation={data.invitation} settings={data.settings} mode="public" />
{/key}

<style>:global(body) { margin:0 }</style>
