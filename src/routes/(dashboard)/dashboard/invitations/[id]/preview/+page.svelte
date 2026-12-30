<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Pratinjau · {data.invitation.title}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#key data.invitation}
	<data.Renderer invitation={data.invitation} settings={data.settings} mode="preview" />
{/key}

<style>
	:global(body) { margin: 0; }
</style>
