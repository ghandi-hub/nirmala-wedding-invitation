<script lang="ts">
  import type { PageProps } from './$types';
  import Button from '$lib/components/ui/Button.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';

  let { data }: PageProps = $props();

  const publishedCount = $derived(data.invitations.filter((i) => i.status === 'published').length);
  const draftCount = $derived(data.invitations.filter((i) => i.status === 'draft').length);
  const recent = $derived(data.invitations.slice(0, 5));
</script>

<div class="dashboard-home">
  <header class="page-header">
    <div>
      <p class="eyebrow">Ringkasan workspace</p>
      <h1>Selamat datang</h1>
      <p class="lead">Kelola undangan dan pantau respons tamu dari satu tempat.</p>
    </div>
    <Button href="/dashboard/invitations" variant="primary">Buat undangan</Button>
  </header>

  <section class="stats" aria-label="Ringkasan undangan">
    <article>
      <strong>{data.invitations.length}</strong>
      <span>Total undangan</span>
    </article>
    <article>
      <strong>{publishedCount}</strong>
      <span>Sudah diterbitkan</span>
    </article>
    <article>
      <strong>{draftCount}</strong>
      <span>Draft</span>
    </article>
  </section>

  <section class="panel" aria-labelledby="recent-heading">
    <div class="panel-header">
      <h2 id="recent-heading">Undangan terbaru</h2>
      {#if data.invitations.length > 0}
        <a class="panel-link" href="/dashboard/invitations">Lihat semua undangan</a>
      {/if}
    </div>

    {#if data.invitations.length}
      <div class="invite-list">
        {#each recent as invite (invite.id)}
          <a class="invite-row" href={'/dashboard/invitations/' + invite.id}>
            <span class="invite-main">
              <strong>{invite.title}</strong>
              <small>/{invite.slug}</small>
            </span>
            <Badge tone={invite.status === 'published' ? 'success' : 'neutral'}>
              {invite.status === 'published' ? 'Terbit' : 'Draft'}
            </Badge>
          </a>
        {/each}
      </div>
    {:else}
      <EmptyState
        title="Belum ada undangan"
        description="Buat undangan pertama Anda untuk mulai membagikan tautan personal ke tamu."
      >
        {#snippet action()}
          <Button href="/dashboard/invitations" variant="primary">Buat undangan</Button>
        {/snippet}
      </EmptyState>
    {/if}
  </section>
</div>

<style>
  .dashboard-home { display: grid; gap: var(--space-24); }
  .page-header { display: flex; justify-content: space-between; align-items: center; gap: var(--space-24); flex-wrap: wrap; }
  .eyebrow { letter-spacing: 0.14em; font-size: 0.75rem; color: var(--color-accent); font-weight: 600; text-transform: uppercase; margin: 0; }
  h1 { font: italic 600 clamp(1.75rem, 4vw, 2.75rem)/1.15 var(--font-heading); margin: var(--space-8) 0; }
  .lead { color: var(--color-muted); margin: 0; max-width: 48ch; }
  h2 { font: 600 1.25rem var(--font-heading); margin: 0; }

  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-16); }
  .stats article { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: var(--space-16) var(--space-24); }
  .stats strong { display: block; font: 600 1.75rem/1.2 var(--font-heading); margin-bottom: var(--space-4); }
  .stats span { font-size: 0.875rem; color: var(--color-muted); }

  .panel { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: var(--space-24); }
  .panel-header { display: flex; justify-content: space-between; align-items: center; gap: var(--space-16); margin-bottom: var(--space-16); flex-wrap: wrap; }
  .panel-link { font-size: 0.875rem; }
  .invite-list { display: grid; }
  .invite-row {
    display: flex; justify-content: space-between; align-items: center; gap: var(--space-16);
    padding: var(--space-16) 0; border-top: 1px solid var(--color-border);
    color: inherit; text-decoration: none;
  }
  .invite-row:first-child { border-top: 0; padding-top: 0; }
  .invite-row:hover strong { color: var(--color-accent); }
  .invite-main strong { display: block; }
  .invite-main small { color: var(--color-muted); font-size: 0.8125rem; }

  @media (max-width: 600px) {
    .stats { grid-template-columns: 1fr; }
    .stats article { padding: var(--space-16); }
    .page-header :global(.btn) { width: 100%; }
  }
</style>
