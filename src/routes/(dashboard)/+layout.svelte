<script lang="ts">
  import type { LayoutProps } from './$types';
  let { data, children }: LayoutProps = $props();
</script>

<svelte:head><title>Dashboard · Undangan</title></svelte:head>
<div class="shell">
  <aside>
    <a class="brand" href="/dashboard">Kembang Undangan</a>
    <nav aria-label="Navigasi dashboard">
      <a href="/dashboard">Ringkasan</a>
      <a href="/dashboard/invitations">Undangan</a>
      <a href="/dashboard/guests">Tamu</a>
      <a href="/dashboard/settings">Pengaturan</a>
    </nav>
    <div class="account"><span>{data.user.email ?? 'Admin'}</span><form method="POST" action="/logout"><button>Keluar</button></form></div>
  </aside>
  <main>{@render children()}</main>
</div>
<style>
  :global(body){margin:0;background:#f7f3ec;color:#44352d;font-family:system-ui,sans-serif}
  .shell{min-height:100svh;display:grid;grid-template-columns:240px 1fr}
  aside{background:#564438;color:#fff;padding:28px 20px;display:flex;flex-direction:column;gap:32px}
  .brand{color:#fff;text-decoration:none;font:italic 1.35rem Georgia,serif}
  nav{display:grid;gap:8px} nav a{padding:12px;color:#f7eee6;text-decoration:none;border-radius:8px} nav a:hover,nav a:focus-visible{background:#745d4d}
  .account{margin-top:auto;font-size:.8rem;display:grid;gap:12px;overflow-wrap:anywhere}button{border:1px solid #fff;background:transparent;color:#fff;border-radius:6px;padding:8px 12px;cursor:pointer}
  main{padding:clamp(24px,5vw,56px);min-width:0}
  @media(max-width:720px){.shell{display:block}aside{position:sticky;top:0;z-index:2;padding:14px 16px;display:block}.brand{display:block;margin-bottom:10px}nav{display:flex;overflow:auto;gap:4px}nav a{white-space:nowrap;padding:8px}.account{display:none}main{padding:24px 16px}}
</style>
