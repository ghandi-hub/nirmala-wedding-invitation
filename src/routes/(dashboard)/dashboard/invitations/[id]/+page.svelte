<script lang="ts">
  import type { PageProps } from './$types';
  import StudioEditor from '$lib/components/studio/StudioEditor.svelte';
  let { data }: PageProps = $props();
</script>

<svelte:head><title>Studio · Kembang Undangan</title></svelte:head>
{#if data.studio}
  <StudioEditor initial={data.studio.state} invitationId={data.invitation.id}
    initialStatus={data.studio.status} initialRevision={data.studio.revision}
    initialTracks={data.studio.tracks} previewRevision={data.studio.revision} />
{:else}
  <p>Undangan tidak ditemukan.</p>
{/if}
