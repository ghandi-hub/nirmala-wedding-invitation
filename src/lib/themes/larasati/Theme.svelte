<script lang="ts">
  import '@fontsource/hurricane/latin-400.css';
  import '@fontsource/crimson-text/latin-400.css';
  import '@fontsource/crimson-text/latin-700.css';
  import { onMount, tick, untrack } from 'svelte';
  import type { ThemeProps } from '../contract';
  import type { ArtSundaSettings } from '../art-sunda/manifest';
  import Audio from '$lib/components/invitation/Audio.svelte';
  import Scene from './Scene.svelte';
  import Monogram from '../anselma/Monogram.svelte';
  import Sections from './Sections.svelte';

  let { invitation, settings, mode, skipCover = false }: ThemeProps<ArtSundaSettings> = $props();
  let opened = $state(untrack(() => skipCover));
  let ready = $state(false);
  let intro = $state<HTMLElement>();
  let audio = $state<ReturnType<typeof Audio>>();
  let title = $derived(invitation.editorDetails?.headline || invitation.title);
  let ornaments = $derived(settings.ornaments);
  let tag = $derived('#'+invitation.title.replace(/[^\p{L}\p{M}\p{N}]/gu,'')+'InLove');

  let wide = $state(false);
  onMount(() => {
    ready = true;
    const desktop = matchMedia('(min-width:800px)');
    const sync = () => {
      wide = desktop.matches;
      if (wide) opened = true;
    };
    sync();
    desktop.addEventListener('change', sync);
    return () => desktop.removeEventListener('change', sync);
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
    const watch = () => node.querySelectorAll('[data-reveal]:not(.visible)').forEach(el => observer.observe(el));
    watch();
    const changes = new MutationObserver(watch);
    changes.observe(node, {childList:true,subtree:true});
    return () => { observer.disconnect(); changes.disconnect(); };
  }
</script>

{#snippet wreath()}
  <div class="wreath"><Monogram couple={invitation.couple} {ornaments} /></div>
{/snippet}

<main style:--ink={settings.accentColor} {@attach reveal}>
  {#if invitation.audio}<Audio bind:this={audio} src={invitation.audio} />{/if}
  <aside class={{opened}} aria-hidden={opened}>
    <div class="gate">
      <Scene scene={wide ? 'wide' : 'opening'} {ornaments} />
      <div class="welcome" data-reveal>
        <div class="names">{wide ? title : title.replace(/\s*&\s*/g,'\n&\n')}</div>
        <p>Hai {invitation.guestDisplayName}</p>
        {#if !opened}<button disabled={!ready} onclick={open}>Buka Undangan</button>{/if}
      </div>
    </div>
  </aside>
  {#if opened}
    <div class="pages">
      <section tabindex="-1" bind:this={intro} aria-label="Pembukaan">
        <Scene scene={wide ? 'wideHero' : 'hero'} {ornaments} />
        <div class="heading" data-reveal>
          {@render wreath()}
          <p>{invitation.editorDetails?.subheadline || 'Wedding Invitation'}</p>
          <h1>{title}</h1>
        </div>
        {#if invitation.cover}
          <img class="portrait" src={invitation.cover.src} alt={invitation.cover.alt} />
        {/if}
        <p class="tag">{invitation.editorDetails?.dateBadge || tag}</p>
      </section>
      <Sections {invitation} {ornaments} interactive={mode === 'public'} />
      <footer>
        <Scene scene="end" {ornaments} />
        <div class="closing" data-reveal>
          {@render wreath()}
          <p>Wedding Invitation</p><h2>{title}</h2><p>{tag}</p>
        </div>
      </footer>
    </div>
  {/if}
</main>

<style>
  main {--script:Hurricane,cursive;--surface-ink:#613947;--note-bg:#eadfca;--field-border:#ad8c62;
    color:#57411c;text-align:center;font:400 16px/1.45 'Crimson Text',Georgia,serif;overflow-wrap:anywhere;background:#f3e4d8;min-height:100svh}
  main :global(*) {box-sizing:border-box}
  aside,.pages {container-type:inline-size;overflow:clip}
  aside {background:#f3e4d8}
  .gate,section,footer {position:relative;isolation:isolate;overflow:clip;display:grid;place-items:center}
  .gate {min-height:100svh;padding:28svh 0}
  aside.opened {display:none}
  .welcome,.heading,.closing,.tag {position:relative;z-index:3;width:66%;color:var(--ink)}
  .names,h1,h2 {font:400 min(15.38cqw,70px)/1.4 var(--script);white-space:pre-line;margin:0 auto;text-wrap:balance}
  .names {line-height:1.38}
  p {margin:0}
  .welcome p {margin:2cqw 0 7cqw}
  button {background:#613947;color:#fff8ec;border:0;border-radius:40px;padding:11px 20px;font:inherit;cursor:pointer;min-height:45px}
  section {background:#f6eee6;min-height:max(100svh,205cqw);padding:10cqw 0 45cqw;align-content:center}
  section:focus {outline:none}
  .heading,.closing,.tag {color:#57411c}
  h1,h2 {margin:2cqw auto 6cqw;color:var(--ink);max-width:4.2em}
  .portrait {position:relative;width:52%;aspect-ratio:.705;object-fit:cover;border:1px solid #c49c62;outline:3px solid #c49c62;outline-offset:7px;border-radius:100vw}
  .tag {margin-top:5cqw}
  footer {min-height:199cqw;padding:48cqw 0;background:#f3e4d8}
  .closing {width:58%}
  .closing h2 {font-size:13cqw;margin:2cqw auto 4cqw}
  .wreath {container-type:inline-size;width:58cqw;margin:auto}
  @media(max-width:799px){
    .names {font-size:min(15.38cqw,7.15svh)}
    .gate {max-width: max(390px,65svh);margin:auto}
  }
  @media(min-width:800px){
    main {display:grid;grid-template-columns:minmax(0,1fr) clamp(420px,39vw,560px);align-items:start}
    aside {grid-column:1/-1;background:linear-gradient(#f3e4d8b3,#f3e4d8b3),url('/themes/larasati/bg-overlay-min.png') center/cover}
    aside.opened {grid-column:1;position:sticky;top:0;display:block;max-height:100svh;overflow:auto}
    .gate {background:#f3e4d8;padding:18svh 0}
    .heading {width:80%}
    section {padding:9cqw 0 17cqw;min-height:max(100svh,162cqw)}
    h1 {font-size:11cqw;max-width:none;margin:1cqw auto 4cqw}
    .portrait {width:57%}
    .tag {width:60%;text-shadow:0 0 4px #fff9ed,0 0 8px #fff9ed}
    .welcome {max-width:60%}
    .names {font-size:min(12cqw,8svh,72px);max-width:5em}
    .welcome p {margin:1svh 0 3svh}
  }
  @media(prefers-reduced-motion:no-preference){
    main :global([data-reveal].visible:not(.scene)) {animation:rise 1.2s ease .3s backwards}
  }
  @keyframes rise {from {transform:translateY(36px);opacity:0}}
</style>
