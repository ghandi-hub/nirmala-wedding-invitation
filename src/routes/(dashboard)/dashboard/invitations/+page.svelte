<script lang="ts">
  import type { PageProps } from './$types';
  import Badge from '$lib/components/ui/Badge.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';

  let { data }: PageProps = $props();

  let query = $state('');
  let status = $state('all');

  const filtered = $derived(
    data.invitations.filter((invite) => {
      const matchStatus = status === 'all' || invite.status === status;
      const q = query.trim().toLowerCase();
      const matchQuery = !q || invite.title.toLowerCase().includes(q) || invite.slug.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    })
  );
</script>

<div class="invitations-page">
  <header class="page-header">
    <div>
      <p class="eyebrow">Konten</p>
      <h1>Undangan</h1>
      <p class="lead">Kelola semua undangan dalam workspace Anda.</p>
    </div>
    <button type="button" class="btn primary" disabled aria-disabled="true" title="Pembuatan undangan baru belum tersedia">Buat undangan</button>
  </header>

  <div class="toolbar" role="search">
    <label class="search-field">
      <span class="visually-hidden">Cari undangan</span>
      <input class="input" type="search" placeholder="Cari judul atau slug…" bind:value={query} />
    </label>
    <div class="status-filter" role="group" aria-label="Filter status">
      <button type="button" class={status === 'all' ? 'active' : ''} onclick={() => (status = 'all')} aria-pressed={status === 'all'}>Semua</button>
      <button type="button" class={status === 'published' ? 'active' : ''} onclick={() => (status = 'published')} aria-pressed={status === 'published'}>Terbit</button>
      <button type="button" class={status === 'draft' ? 'active' : ''} onclick={() => (status = 'draft')} aria-pressed={status === 'draft'}>Draft</button>
    </div>
  </div>

  {#if data.invitations.length === 0}
    <EmptyState
      title="Belum ada undangan"
      description="Undangan yang Anda buat akan tampil di sini beserta status dan revisinya."
    />
  {:else if filtered.length === 0}
    <EmptyState title="Tidak ada undangan yang cocok" description="Coba ubah kata kunci atau filter status." />
  {:else}
    <section class="table" aria-label="Daftar undangan">
      <div class="thead" aria-hidden="true">
        <span>Judul</span><span>Status</span><span>Revisi</span><span></span>
      </div>
      {#each filtered as invite (invite.id)}
        <a class="row" href={'/dashboard/invitations/' + invite.id}>
          <span class="cell-title">
            <strong>{invite.title}</strong>
            <small>/{invite.slug}</small>
          </span>
          <span class="cell-status">
            <Badge tone={invite.status === 'published' ? 'success' : 'neutral'}>
              {invite.status === 'published' ? 'Terbit' : 'Draft'}
            </Badge>
          </span>
          <span class="cell-revision">Revisi {invite.revision}</span>
          <span class="cell-action" aria-hidden="true">Kelola</span>
        </a>
      {/each}
    </section>
  {/if}
</div>

<style>
  .invitations-page { display: grid; gap: var(--space-24); }
  .page-header { display: flex; justify-content: space-between; align-items: end; gap: var(--space-24); flex-wrap: wrap; }
  .eyebrow { letter-spacing: 0.14em; font-size: 0.75rem; color: var(--color-accent); font-weight: 600; text-transform: uppercase; margin: 0; }
  h1 { font: italic 600 clamp(1.75rem, 4vw, 2.75rem)/1.15 var(--font-heading); margin: var(--space-8) 0; }
  .lead { color: var(--color-muted); margin: 0; }
  .btn.primary { background: var(--color-accent); color: #fff; border: 1px solid var(--color-accent); border-radius: var(--radius-sm); padding: 10px 16px; font: 500 0.9375rem var(--font-body); cursor: not-allowed; opacity: 0.55; }

  .toolbar { display: flex; gap: var(--space-12); align-items: center; flex-wrap: wrap; }
  .search-field { flex: 1; min-width: 200px; }
  .search-field .input { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: var(--color-surface); font: 1rem var(--font-body); color: var(--color-ink); }
  .status-filter { display: flex; gap: var(--space-4); }
  .status-filter button { padding: 8px 12px; border-radius: var(--radius-sm); border: 1px solid var(--color-border); background: var(--color-surface); color: var(--color-muted); font: 500 0.875rem var(--font-body); cursor: pointer; }
  .status-filter button.active { background: var(--color-ink); border-color: var(--color-ink); color: #fff; }
  .status-filter button:focus-visible { outline: var(--focus-ring); outline-offset: 2px; }

  .table { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); overflow: hidden; }
  .thead, .row { display: grid; grid-template-columns: minmax(180px, 2fr) 120px 110px 90px; gap: var(--space-16); align-items: center; padding: var(--space-16) var(--space-24); }
  .thead { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--color-muted); background: #FBF8F4; }
  .row { color: inherit; text-decoration: none; border-top: 1px solid var(--color-border); transition: background var(--transition-fast); }
  .row:hover { background: #FBF8F4; }
  .row:focus-visible { outline: var(--focus-ring); outline-offset: -2px; }
  .cell-title strong { display: block; }
  .cell-title small { color: var(--color-muted); font-size: 0.8125rem; }
  .cell-revision { color: var(--color-muted); font-size: 0.875rem; }
  .cell-action { color: var(--color-accent); font-size: 0.875rem; font-weight: 500; }

  @media (max-width: 720px) {
    .thead { display: none; }
    .row { grid-template-columns: 1fr auto; row-gap: var(--space-8); padding: var(--space-16); }
    .cell-revision { grid-column: 1; grid-row: 2; }
    .cell-action { grid-column: 2; grid-row: 1; }
    .status-filter { width: 100%; }
    .status-filter button { flex: 1; }
  }
</style>
