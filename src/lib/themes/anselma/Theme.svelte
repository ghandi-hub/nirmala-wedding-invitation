<script lang="ts">
  import '@fontsource/great-vibes/latin-400.css';
  import { onMount, tick, untrack } from 'svelte';
  import type { ThemeProps } from '../contract';
  import type { ArtSundaSettings } from '../art-sunda/manifest';
  import Sections from './Sections.svelte';
  import Artwork from './Artwork.svelte';
  import Monogram from './Monogram.svelte';
  import '@fontsource/lancelot/latin-400.css';
  import Audio from '$lib/components/invitation/Audio.svelte';

  let { invitation, settings, mode, skipCover = false }: ThemeProps<ArtSundaSettings> = $props();
  let opened = $state(untrack(() => skipCover));
  let ready = $state(false);
  let intro = $state<HTMLElement>();
  let audio = $state<ReturnType<typeof Audio>>();
  let motion = $state(false);
  let wide = $state(false);

  let title = $derived(invitation.editorDetails?.headline || invitation.title);

  onMount(() => {
    ready = true;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const desktop = matchMedia('(min-width:800px)');
    const update = () => { motion = !reduced.matches; wide = desktop.matches; };
    desktop.addEventListener('change', update);
    update();
    reduced.addEventListener('change', update);
    return () => { reduced.removeEventListener('change', update); desktop.removeEventListener('change', update); };
  });

  async function open() {
    if (opened) return;
    opened = true;
    void audio?.play();
    await tick();
    intro?.focus({preventScroll:true});
    window.scrollTo(0,0);
  }

  function reveal(node: HTMLElement) {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
    const watch = () => node.querySelectorAll('[data-reveal]').forEach(el => {
      if (!el.classList.contains('visible')) observer.observe(el);
    });
    watch();
    const changes = new MutationObserver(watch);
    changes.observe(node, {childList:true,subtree:true});
    return () => { observer.disconnect(); changes.disconnect(); };
  }
</script>

<main style:--ink={settings.accentColor}>
  {#if invitation.audio}<Audio bind:this={audio} src={invitation.audio} />{/if}
  <aside class={{opened}} aria-hidden={opened}>
    {#if motion && (!opened || wide)}
      <video muted autoplay playsinline preload="auto" aria-hidden="true" src="/themes/anselma/source/vid-mb.mp4"></video>
    {/if}
    <div class="names">{title}</div>
    <div class="recipient">
      <p>Hai {invitation.guestDisplayName}</p>
      {#if !opened}<button disabled={!ready} onclick={open}>Buka Undangan</button>{/if}
    </div>
  </aside>
  {#if opened}
    <div class="pages" {@attach reveal}>
      <section tabindex="-1" bind:this={intro} aria-label="Pembukaan">
        <Artwork scene="hero" photo={invitation.cover} ornaments={settings.ornaments} />
        <div class="heading">
          <Monogram couple={invitation.couple} ornaments={settings.ornaments} compact />
          <p>{invitation.editorDetails?.subheadline || 'Wedding Invitation'}</p>
          <h1>{title}</h1>
          <p>{invitation.editorDetails?.dateBadge || '#' + title.replace(/[\s&]/g,'')}</p>
        </div>
      </section>
      <Sections {invitation} ornaments={settings.ornaments} interactive={mode === 'public'} />
    </div>
  {/if}
</main>

<style>
  main {--script:'Great Vibes',cursive;--surface-ink:#79180e;--field-text:#4e291e;--field-border:#ad8c62;--note-bg:#fff4d8;
    background:#f6f2e4;color:var(--ink);text-align:center;font:400 16px/1.55 Lancelot,Georgia,serif;overflow-wrap:anywhere;min-height:100svh}
  main :global(*) {box-sizing:border-box}
  aside {position:relative;isolation:isolate;min-height:100svh;display:flex;flex-direction:column;justify-content:center;align-items:center;
    background:url('/themes/anselma/source/Orn-61.png') center/cover;padding:42svh 12% 12svh;gap:12svh}
  aside.opened {display:none}
  video,aside::after {position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2;pointer-events:none}
  aside::after {content:'';z-index:-1;background:radial-gradient(ellipse 48% 49% at 50% 54%,#fff7e6eb 12%,#fff8e3a8 53%,transparent)}
  .names {font:400 clamp(48px,14vw,64px)/1.18 var(--script);max-width:6em}
  p {margin:0}
  .recipient {font-weight:bold;text-shadow:0 0 6px #fff}
  button {margin-top:5px;background:#741c12ed;color:#fff8ec;border:0;border-radius:14px;padding:11px 16px;font:inherit;cursor:pointer;min-height:46px}
  .pages {overflow:clip;container-type:inline-size}
  section {position:relative;min-height:195cqw;padding-bottom:100cqw;background:#f6f3e7;isolation:isolate}
  section:focus {outline:none}
  .heading {position:relative;padding-top:34cqw;color:#815837;max-width:76%;margin:auto;line-height:1.3}
  h1 {font:400 11cqw/1.25 var(--script);color:var(--ink);margin:3cqw 0}
  @media(min-width:800px){
    main {display:grid;grid-template-columns:minmax(0,1fr) clamp(420px,39vw,560px);align-items:start}
    aside {grid-column:1/-1;min-height:100svh;padding:15svh 10%;gap:4svh}
    aside.opened {grid-column:1;position:sticky;top:0;display:flex}
    .names {max-width:100%}
  }
  @media(prefers-reduced-motion:no-preference){
    .heading {animation:rise 2s ease 2.8s backwards}
    .pages :global(.visible:not(.art):not(.person):not(.featured)) {animation:rise 1.2s ease backwards}
    aside:not(.opened) .names,.recipient {animation:rise 1.2s ease backwards}
  }
  @keyframes rise {from {transform:translateY(32px);opacity:0}}
</style>
