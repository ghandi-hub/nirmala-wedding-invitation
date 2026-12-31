<script lang="ts">
  import type { PageProps } from './$types';
  import { onMount } from 'svelte';
  import { applyEditorPreview } from '$lib/domain/editor-preview';
  import { studioPreview } from '$lib/domain/studio-preview';
  import type { InvitationViewModel } from '$lib/domain/invitations';
  let { data }: PageProps = $props();
  let preview = $state<InvitationViewModel | null>(null);
  onMount(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent || window.parent === window) return;
      const message = event.data;
      if (data.studio && message?.type === 'studio-preview') {
        preview = studioPreview(data.invitation, message.state);
        return;
      }
      if (!message || message.type !== 'editor-preview' || typeof message.action !== 'string' ||
          !message.fields || typeof message.fields !== 'object') return;
      const fields = Object.fromEntries(Object.entries(message.fields).filter((entry): entry is [string, string] =>
        typeof entry[1] === 'string' && entry[1].length <= 20000));
      preview = applyEditorPreview(data.invitation, message.action, fields);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (data.studio && event.key === 'Escape' && window.parent !== window) {
        window.parent.postMessage({ type: 'studio-close-preview' }, window.location.origin);
      }
    };
    window.addEventListener('message', receive);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('message', receive);
      window.removeEventListener('keydown', handleKey);
    };
  });
</script>

<svelte:head><title>Pratinjau · {data.invitation.title}</title><meta name="robots" content="noindex" /></svelte:head>
<data.Renderer invitation={preview ?? data.invitation} settings={data.settings} mode="preview" />
<style>:global(body) { margin: 0; }</style>
