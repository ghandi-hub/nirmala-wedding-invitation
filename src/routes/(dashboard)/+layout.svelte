<script lang="ts">
  import { page } from '$app/stores';
  import type { LayoutProps } from './$types';

  let { data, children }: LayoutProps = $props();

  const items = [
    { href: '/dashboard', label: 'Ringkasan' },
    { href: '/dashboard/invitations', label: 'Undangan' },
    { href: '/dashboard/guests', label: 'Tamu' },
    { href: '/dashboard/settings', label: 'Pengaturan' }
  ];

  let mobileOpen = $state(false);
  const pathname = $derived($page.url.pathname);

  function isActive(href: string) {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname === href || pathname.startsWith(href + '/');
  }
</script>

<svelte:head><title>Dashboard · Kembang Undangan</title></svelte:head>

<div class="ui-shell dashboard-shell">
  <aside class="sidebar">
    <a class="brand" href="/dashboard">
      <svg aria-hidden="true" viewBox="0 0 120 74" width="26" height="17" fill="none" stroke="currentColor" stroke-width="3">
        <path d="M60 69Q23 32 60 4Q97 32 60 69ZM60 69Q22 68 17 21Q55 22 60 69ZM60 69Q98 68 103 21Q65 22 60 69Z"/>
      </svg>
      <span>Kembang Undangan</span>
    </a>

    <nav aria-label="Navigasi dashboard">
      {#each items as item}
        <a href={item.href} class={isActive(item.href) ? 'active' : ''} aria-current={isActive(item.href) ? 'page' : undefined}>
          <span class="marker" aria-hidden="true"></span>
          {item.label}
        </a>
      {/each}
    </nav>

    <div class="account">
      <span class="account-email">{data.user.email ?? 'Admin'}</span>
      <form method="POST" action="/logout"><button type="submit">Keluar</button></form>
    </div>
  </aside>

  <div class="mobile-bar">
    <a class="brand" href="/dashboard">Kembang Undangan</a>
    <button type="button" class="menu-toggle" onclick={() => (mobileOpen = !mobileOpen)} aria-expanded={mobileOpen} aria-controls="mobile-nav">
      {mobileOpen ? 'Tutup' : 'Menu'}
    </button>
    {#if mobileOpen}
      <nav id="mobile-nav" class="mobile-nav" aria-label="Navigasi dashboard mobile">
        {#each items as item}
          <a href={item.href} class={isActive(item.href) ? 'active' : ''} aria-current={isActive(item.href) ? 'page' : undefined} onclick={() => (mobileOpen = false)}>
            {item.label}
          </a>
        {/each}
        <form method="POST" action="/logout"><button type="submit">Keluar</button></form>
      </nav>
    {/if}
  </div>

  <main class="dashboard-main">
    <div class="ui-container">{@render children()}</div>
  </main>
</div>

<style>
  :global(body) { margin: 0; }
  .dashboard-shell { min-height: 100svh; display: grid; grid-template-columns: 248px 1fr; }
  .sidebar {
    background: #564438; color: #F7EEE6; padding: var(--space-24) var(--space-16);
    display: flex; flex-direction: column; gap: var(--space-32);
    position: sticky; top: 0; height: 100svh;
  }
  .brand { display: inline-flex; align-items: center; gap: var(--space-8); color: #fff; text-decoration: none; font: italic 600 1.125rem var(--font-heading); padding-inline: var(--space-8); }
  .brand svg { color: var(--color-gold); flex-shrink: 0; }
  .sidebar nav { display: grid; gap: var(--space-4); }
  .sidebar nav a {
    display: flex; align-items: center; gap: var(--space-8);
    padding: 10px 12px; color: #EDE1D5; text-decoration: none; border-radius: var(--radius-sm);
    font-size: 0.9375rem; transition: background var(--transition-fast), color var(--transition-fast);
  }
  .sidebar nav a:hover { background: #6B5546; color: #fff; }
  .sidebar nav a:focus-visible { outline: 2px solid var(--color-gold); outline-offset: 2px; }
  .sidebar nav a.active { background: #6B5546; color: #fff; font-weight: 600; }
  .sidebar nav a .marker { width: 3px; height: 18px; border-radius: 2px; background: transparent; flex-shrink: 0; }
  .sidebar nav a.active .marker { background: var(--color-gold); }
  .account { margin-top: auto; display: grid; gap: var(--space-8); font-size: 0.8125rem; overflow-wrap: anywhere; padding-inline: var(--space-8); padding-top: var(--space-16); border-top: 1px solid rgba(255, 255, 255, 0.14); }
  .account-email { color: #D8C7B4; }
  .account button, .mobile-nav button {
    border: 1px solid rgba(255, 255, 255, 0.5); background: transparent; color: #fff;
    border-radius: var(--radius-sm); padding: 8px 12px; cursor: pointer; font: 500 0.875rem var(--font-body);
    transition: background var(--transition-fast);
  }
  .account button:hover, .mobile-nav button:hover { background: rgba(255, 255, 255, 0.12); }
  .account button:focus-visible, .mobile-nav button:focus-visible { outline: 2px solid var(--color-gold); outline-offset: 2px; }

  .dashboard-main { min-width: 0; padding-block: var(--space-48); }

  .mobile-bar { display: none; }
  @media (max-width: 860px) {
    .dashboard-shell { display: block; }
    .sidebar { display: none; }
    .mobile-bar {
      display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-12);
      position: sticky; top: 0; z-index: 10; background: #564438; color: #fff;
      padding: var(--space-12) var(--space-16);
    }
    .mobile-bar .brand { padding-inline: 0; }
    .menu-toggle {
      margin-left: auto; border: 1px solid rgba(255, 255, 255, 0.5); background: transparent;
      color: #fff; border-radius: var(--radius-sm); padding: 6px 12px; cursor: pointer; font: 500 0.875rem var(--font-body);
    }
    .menu-toggle:focus-visible { outline: 2px solid var(--color-gold); outline-offset: 2px; }
    .mobile-nav { flex-basis: 100%; display: grid; gap: var(--space-4); padding-top: var(--space-8); }
    .mobile-nav a { padding: 10px 8px; color: #EDE1D5; text-decoration: none; border-radius: var(--radius-sm); }
    .mobile-nav a.active { background: #6B5546; color: #fff; font-weight: 600; }
    .mobile-nav button { justify-self: start; }
    .dashboard-main { padding-block: var(--space-24); }
  }
</style>
