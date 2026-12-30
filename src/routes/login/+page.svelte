<script lang="ts">
  import type { PageProps } from './$types';
  let { form }: PageProps = $props();
</script>
<svelte:head><title>Masuk dashboard</title></svelte:head>
<main>
  <form method="POST">
    <p class="eyebrow">Wedding Invitation Studio</p>
    <h1>Masuk dashboard</h1>
    <label>Email<input name="email" type="email" autocomplete="username" required /></label>
    <label>Kata sandi<input name="password" type="password" autocomplete="current-password" minlength="8" required /></label>
    {#if form?.message}<p role="alert">{form.message}</p>{/if}
    <button>Masuk</button>
  </form>
</main>
<style>
  :global(body){margin:0;background:#f8f4ec;color:#564438}
  main{min-height:100svh;display:grid;place-items:center;padding:24px}
  form{width:min(100%,380px);padding:42px 30px;background:#fff;border:1px solid #dccbb5;box-shadow:0 18px 50px #56443818;border-radius:12px}
  h1{font:italic 2.4rem Georgia,serif;margin:8px 0 28px}.eyebrow{text-transform:uppercase;letter-spacing:.14em;font:11px system-ui}
  label{display:grid;gap:6px;margin:16px 0;font:14px system-ui}input{font:16px system-ui;padding:11px;border:1px solid #bca994;border-radius:5px}
  button{width:100%;padding:12px;background:#564438;color:#fff;border:0;border-radius:5px;font:600 15px system-ui;cursor:pointer}
  [role=alert]{padding:10px;background:#fff0f0;color:#8a2d2d;font:14px system-ui}
</style>
