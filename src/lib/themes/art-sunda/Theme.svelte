<script lang="ts">
  import '@fontsource/playfair-display/latin-500.css';
  import '@fontsource/playfair-display/latin-700.css';
  import '@fontsource/great-vibes/latin-400.css';
  import '@fontsource/cormorant-infant/latin-700.css';
  import { tick, onDestroy, onMount, untrack } from 'svelte';
  import type { ArtSundaSettings } from './manifest';
  import type { ThemeProps } from '../contract';
  import Audio from '$lib/components/invitation/Audio.svelte';
  import Showcase from './Showcase.svelte';
  import Details from './Details.svelte';
  import Lower from './Lower.svelte';

  let { invitation, settings, mode, skipCover = false }: ThemeProps<ArtSundaSettings> = $props();
  let ready = $state(false);
  let motion = $state(false);
  let film = $state<HTMLVideoElement>();
  let playing = $state(false);
  let fallback = $state(false);
  onMount(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      motion = !media.matches;
      if (!motion && opened) fallback = true;
    };
    update();
    media.addEventListener('change', update);
    ready = true;
    return () => {
      media.removeEventListener('change', update);
      film?.pause();
    };
  });
  let opened = $state(untrack(() => skipCover));
  let cover = $state(untrack(() => !skipCover));
  let intro = $state<HTMLElement>();
  let audio = $state<ReturnType<typeof Audio>>();
  let timer: ReturnType<typeof setTimeout>;
  let failed = $state(false);

  function reveal(node: HTMLElement) {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches || !('IntersectionObserver' in window) || !('MutationObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      for (const item of entries) {
        if (!item.isIntersecting) continue;
        item.target.classList.add('enter');
        observer.unobserve(item.target);
      }
    });
    node.classList.add("observed");
    function visit(element: Element, add: boolean) {
      const update = (item: Element) => {
        if (add) {
          if (!item.classList.contains('enter')) observer.observe(item);
        } else observer.unobserve(item);
      };
      if (element.matches('[data-reveal]')) update(element);
      element.querySelectorAll('[data-reveal]').forEach(update);
    }
    visit(node, true);
    // The editor can add or remove sections after the invitation has opened.
    const changes = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'attributes' && record.target instanceof Element) {
          visit(record.target, record.target.hasAttribute('data-reveal'));
        }
        for (const item of record.removedNodes) if (item instanceof Element) visit(item, false);
        for (const item of record.addedNodes) if (item instanceof Element) visit(item, true);
      }
    });
    changes.observe(node, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-reveal'] });
    return () => { changes.disconnect(); observer.disconnect(); };
  }

  async function openInvitation() {
    if (opened) return;
    opened = true;
    if (motion && film) {
      void film.play().catch(() => fallback = true);
    } else fallback = true;
    void audio?.play();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer = setTimeout(() => cover = false, reduce ? 0 : 1500);
    await tick();
    window.scrollTo(0,0);
    intro?.focus({ preventScroll:true });
  }

  onDestroy(() => clearTimeout(timer));
</script>

<main class={{sunda:true, plain:!settings.ornaments, 'studio-preview':skipCover}} style:--ink={settings.accentColor}>
  {#if cover}
    <section class={{cover:true, leaving:opened}} inert={opened} aria-label="Sampul">
      <div class="panel">
        {#if invitation.cover && !failed}
          <img src={invitation.cover.src} alt={invitation.cover.alt} width={invitation.cover.width}
            height={invitation.cover.height} fetchpriority="high" onerror={() => failed = true} />
        {/if}
        <p>{invitation.editorDetails?.subheadline || 'The Wedding Of'}</p>
        <h1>{invitation.editorDetails?.headline || invitation.title}</h1>
        {#if invitation.editorDetails?.dateBadge}<p>{invitation.editorDetails.dateBadge}</p>{/if}
      </div>
      <div class="address">
        <p>Kepada Bapak/Ibu/Saudara/i</p>
        <strong>{invitation.guestDisplayName}</strong>
        <p>Di Tempat</p>
        <button disabled={!ready} onclick={openInvitation}>
          <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
            <path fill="currentColor" d="M1 6 8 1l7 5-7 5zM1 7l7 5 7-5v8H1z"/>
          </svg>
          Buka Undangan
        </button>
      </div>
    </section>
  {/if}
  {#if invitation.audio}<Audio bind:this={audio} src={invitation.audio} />{/if}
  <section class={{hero:true, playing, fallback}} hidden={!opened} tabindex="-1" bind:this={intro} aria-label="Pembukaan">
    {#if motion && !fallback && !skipCover}
      <video bind:this={film} aria-hidden="true" muted playsinline preload="auto"
        src="/themes/art-sunda/opening.mp4" onplaying={() => playing = true}
        onerror={() => fallback = true}></video>
    {/if}
    {#if opened}
      <p>{invitation.editorDetails?.subheadline || 'The Wedding Of'}</p>
      {#if invitation.cover && !failed}
        <img src={invitation.cover.src} alt={invitation.cover.alt} width={invitation.cover.width} height={invitation.cover.height} />
      {/if}
      <h1>{invitation.editorDetails?.headline || invitation.title}</h1>
    {/if}
  </section>
  {#if opened}
    <div {@attach reveal}>
      {#if invitation.editorDetails?.greeting || invitation.editorDetails?.quote}
        <section class="opening" aria-label="Salam pembuka">
          {#if invitation.editorDetails.greeting}<h2>{invitation.editorDetails.greeting}</h2>{/if}
          {#if invitation.editorDetails.quote}<p>{invitation.editorDetails.quote}</p>{/if}
          {#if invitation.editorDetails.quoteSource}<p>{invitation.editorDetails.quoteSource}</p>{/if}
        </section>
      {/if}
      <Details {invitation} />
      {#if invitation.gallery.length >= 3}<Showcase photos={invitation.gallery} />{/if}
      <Lower {invitation} interactive={mode === "public"} />
    </div>
  {/if}
</main>

<style>
  .studio-preview .hero :is(p, img, h1) { animation: none !important; }
  .opening { padding: 40px 24px; background: #f5ece0 var(--paper) center / cover; }
  .opening p { line-height: 1.6; margin-top: 12px; white-space: pre-line; }
  .sunda {
    --script: 'Great Vibes', cursive;
    --paper: url('/themes/art-sunda/cover.webp');
    --land: url('/themes/art-sunda/land.webp');
    --floral: url('/themes/art-sunda/flowers.webp');
    max-width: 450px; margin: auto; color: var(--ink); text-align: center;
    overflow-wrap: anywhere; overflow: clip; font: 500 16px/1.5 'Playfair Display', Georgia, serif;
  }

  .sunda.plain { --floral: none }
  .sunda :global(*) { box-sizing: border-box }
  .sunda :global(:focus-visible) { outline: 3px solid #007475; outline-offset: 3px }
  .cover, .hero { background: var(--paper-bg, #f5ece0) var(--paper) center / cover; min-height: 100svh; }
  .cover { padding: 50px 50px 90px; }
  .leaving { position: fixed; inset: 0; margin: auto; max-width: 450px; z-index: 999; pointer-events: none; animation: leave 1.5s cubic-bezier(.37,0,.63,1) forwards }
  .panel { padding: 10px; border: 1px solid #ffffff45; border-radius: 16px; background: var(--panel-bg, #ffffff35); box-shadow: 0 14px 30px #5c47332e; backdrop-filter: blur(5px); animation: rise 1.25s }
  .panel img { display: block; width: 100%; height: clamp(176px,calc(47.5vw + 0.75px),205px); object-fit: cover; object-position: 50% 16%; border: 2px solid white; }
  p, h1 { margin: 0; line-height: 1 }
  .panel p { margin: 5px 0 6px; font-size: 15px }
  h1 { font-size: 23px }
  .address { margin: 102px auto 0; animation: zoom 2s }
  strong { display: block; margin: 15px 0; font-size: 18px; line-height: 1 }
  button { position: relative; display: inline-flex; gap: 5px; align-items: center; font: 700 14px/1 'Playfair Display',serif; margin-top: 20px; padding: 7.5px 8px; color: white; background: var(--surface-ink, var(--ink)); border: 2px solid #fff; border-radius: 8px; cursor: pointer; animation: bounce .75s cubic-bezier(.215,.61,.355,1) }
  button::after { content:''; position:absolute; inset:-7px 0 }
  .hero:focus { outline:none }
  .hero { position:relative; isolation:isolate; background-image:var(--land); padding-top:max(20px,calc(31.5svh - 115px)); font:700 16px/1.3 'Cormorant Infant',serif; text-transform:uppercase }
  /* Opening film is decorative; it must never intercept taps, clicks, or scroll gestures. */
  .hero video { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; z-index:-1; pointer-events:none }
  .hero p { line-height:1.3; margin-bottom:10px }
  .hero img { display:block; margin:auto; width:calc(100% - 160px); height:37svh; object-fit:cover; object-position:50% 20%; border:3px solid var(--ink); border-radius:999px 999px 0 0; box-shadow:0 0 14px #36251e69 }
  .hero h1 { font:inherit; font-size:20px; margin:5px auto 0; padding-inline:12px }
  .hero:not(.fallback) :is(p,img,h1) { animation:zoom 1.25s 7.5s backwards }
  .hero:not(.fallback) p { animation-delay:7s }
  .hero:not(.playing) video { opacity:0 }
  @media(min-width:768px) {
    .hero { padding-top:max(20px,calc(50svh - 306px)); font-size:17px }
    .hero p { margin-bottom:12px }
    .hero img { width:268px; height:352px }
  }
  @media(prefers-reduced-motion:no-preference) { .sunda :global(.observed [data-reveal]:not(.enter):not(:focus-within)) { opacity: 0 } }
  .sunda :global([data-reveal].enter) { animation: rise 1.25s }
  .sunda :global([data-reveal="zoom"].enter) { animation: zoom 1.25s }
  @media(min-width:768px){
    .cover { padding: 82px 70px }
    .panel img { height: 175px }
    .panel p { margin: 5px 0 4px }
    h1 { font-size:30px }
    .address { margin-top:103px; font-size:15px }
    strong { font-size:22px; margin:20px 0 }
    .address p:last-of-type { font-size:18px }
    button { padding:13px 24px }
  }
  @media(min-width:768px) and (min-height:1000px) { .cover { padding-top:109px } }
  @keyframes leave { to { transform: translateY(-100%); opacity: 0 } }
  @keyframes rise { from { transform: translateY(100%); opacity: 0 } }
  @keyframes zoom { from { transform: scale(.3); opacity:0 } 50% { opacity:1 } }
  @keyframes bounce { 0% {transform:scale(.3);opacity:0} 20% {transform:scale(1.1)} 40% {transform:scale(.9)} 60% {transform:scale(1.03);opacity:1} 80% {transform:scale(.97)} }
  @media(prefers-reduced-motion:reduce) { .sunda :global(*) { animation: none !important; transition: none !important } }
</style>
