<script lang="ts">
  import { page } from '$app/state';
</script>
<svelte:head><title>Undangan tidak tersedia</title></svelte:head>
<main>
  <h1>{page.status === 404 ? 'Undangan tidak tersedia' : 'Undangan belum dapat dimuat'}</h1>
  <p>{page.status === 404 ? 'Periksa tautan atau hubungi pengirim undangan.' : 'Silakan coba kembali beberapa saat lagi.'}</p>
</main>
<style>
  :global(body) {margin:0}
  main {display:grid; align-content:center; text-align:center; min-height:100svh; background:#f8f4ec; color:#564438; padding-inline:24px}
  h1 {font:italic 2.3rem Georgia,serif; margin:0}
  p {font:1rem/1.5 system-ui,sans-serif}
</style>
