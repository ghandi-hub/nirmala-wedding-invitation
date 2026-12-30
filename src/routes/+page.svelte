<script lang="ts">
  import { resolve } from "$app/paths"; import type { PageProps } from './$types';
  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Koleksi undangan pernikahan</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<main>
  <section>
    <svg aria-hidden="true" viewBox="0 0 120 74" width="120" height="74" fill="none" stroke="currentColor">
      <path d="M60 69Q23 32 60 4Q97 32 60 69ZM60 69Q22 68 17 21Q55 22 60 69ZM60 69Q98 68 103 21Q65 22 60 69Z"/>
      <path d="M60 69Q18 78 2 43Q30 37 60 69ZM60 69Q102 78 118 43Q90 37 60 69ZM60 69V19"/>
    </svg>
    <p class="label">Undangan pernikahan</p>
    {#if data.catalog.length}
      <h1>{data.catalog.length === 1 ? data.catalog[0]?.displayName : "Koleksi tema"}</h1>
      {#each data.catalog as theme (theme.slug)}
        <p>{theme.category} · Undangan digital</p>
      {/each}
    {:else}
      <h1>Art Sunda</h1>
      <p>Lihat contoh undangan pernikahan bernuansa Sunda dengan nama tamu, galeri foto, dan jadwal acara.</p>
    {/if}
    <a href={resolve("/themes/art-sunda")}>Lihat pratinjau →</a>
  </section>
</main>

<style>
  :global(body) { margin: 0 }
  main { min-height: 100svh; display: grid; place-items: center; background: #f8f4ec; color: #443b31; text-align: center }
  section { margin: 1rem; padding: 4rem clamp(1rem, 6vw, 6rem); border: 1px solid #d8c7ac; outline: 1px solid #d8c7ac; outline-offset: 5px; border-radius: 50% 50% 5px 5px / 35% 35% 5px 5px }
  a { display:inline-block; margin-top:1.5rem; color:inherit; padding:12px; text-underline-offset:5px }
  svg { color: #966c39 }
  h1 { font: italic 400 clamp(2.6rem, 7vw, 5rem)/1.1 Georgia, serif; margin: 1rem 0 }
  p { font: 1rem/1.65 system-ui, sans-serif; max-width: 35ch; margin: auto }
  .label { text-transform: uppercase; letter-spacing: .18em; font-size: .7rem; margin-top: 2rem }
</style>
