<script lang="ts">
  import '@fontsource/playfair-display/latin-500.css';
  import '@fontsource/playfair-display/latin-700.css';
  import '@fontsource/pinyon-script/latin-400.css';
  import { tick, onDestroy, onMount } from 'svelte';
  import type { ArtSundaSettings } from './manifest';
  import type { ThemeProps } from '../contract';
  import Audio from '$lib/components/invitation/Audio.svelte';
  import Showcase from './Showcase.svelte';
  import Details from './Details.svelte';
  import Lower from './Lower.svelte';

  let { invitation, settings }: ThemeProps<ArtSundaSettings> = $props();
  let ready = $state(false);
  onMount(() => { ready = true });
  let opened = $state(false);
  let cover = $state(true);
  let intro = $state<HTMLElement>();
  let audio = $state<ReturnType<typeof Audio>>();
  let timer: ReturnType<typeof setTimeout>;
  let failed = $state(false);

  function reveal(node: HTMLElement) {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      for (const item of entries) {
        if (!item.isIntersecting) continue;
        item.target.classList.add('enter');
        observer.unobserve(item.target);
      }
    });
    node.classList.add("observed");
    node.querySelectorAll('[data-reveal]').forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }

  async function openInvitation() {
    if (opened) return;
    opened = true;
    void audio?.play();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer = setTimeout(() => cover = false, reduce ? 0 : 1500);
    await tick();
    window.scrollTo(0,0);
    intro?.focus({ preventScroll:true });
  }

  onDestroy(() => clearTimeout(timer));
</script>

<main class={{sunda:true, plain:!settings.ornaments}} style:--ink={settings.accentColor}>
  {#if cover}
    <section class={{cover:true, leaving:opened}} inert={opened} aria-label="Sampul">
      <div class="panel">
        {#if invitation.cover && !failed}
          <img src={invitation.cover.src} alt={invitation.cover.alt} width={invitation.cover.width}
            height={invitation.cover.height} fetchpriority="high" onerror={() => failed = true} />
        {/if}
        <p>The Wedding Of</p>
        <h1>{invitation.title}</h1>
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
  {#if opened}
    <div {@attach reveal}>
      <section class="hero" tabindex="-1" bind:this={intro} aria-label="Pembukaan">
        <div>
          <p>The Wedding Of</p>
          <h1>{invitation.title}</h1>
          {#if invitation.events[0]}
            <p>{new Intl.DateTimeFormat('id-ID', {dateStyle:'long',timeZone: invitation.events[0].timeZone}).format(Date.parse(invitation.events[0].startsAt))}</p>
          {/if}
        </div>
      </section>
      <Details {invitation} />
      {#if invitation.gallery.length >= 3}<Showcase photos={invitation.gallery} />{/if}
      <Lower {invitation} />
    </div>
  {/if}
</main>

<style>
  .sunda {
    --script: 'Pinyon Script', cursive;
    --paper: url('/themes/art-sunda/cover.webp');
    --land: url('/themes/art-sunda/land.webp');
    --floral: url('/themes/art-sunda/flowers.webp');
    max-width: 450px; margin: auto; color: var(--ink); text-align: center;
    overflow-wrap: anywhere; overflow: clip; font: 500 16px/1.5 'Playfair Display', Georgia, serif;
  }
  .plain { --floral: none }
  .sunda :global(*) { box-sizing: border-box }
  .sunda :global(:focus-visible) { outline: 3px solid #007475; outline-offset: 3px }
  .cover, .hero { background: #f5ece0 var(--paper) center / cover; min-height: 100svh; }
  .cover { padding: 50px 50px 90px; }
  .leaving { position: fixed; inset: 0; margin: auto; max-width: 450px; z-index: 999; pointer-events: none; animation: leave 1.5s ease-in-out forwards }
  .panel { padding: 10px; border: 1px solid #ffffff45; border-radius: 16px; background: #ffffff35; box-shadow: 0 14px 30px #5c47332e; backdrop-filter: blur(5px); animation: rise 1.25s }
  .panel img { display: block; width: 100%; height: clamp(176px,calc(47.5vw + 0.75px),205px); object-fit: cover; object-position: 50% 16%; border: 2px solid white; }
  p, h1 { margin: 0; line-height: 1 }
  .panel p { margin: 5px 0 6px; font-size: 15px }
  h1 { font-size: 23px }
  .address { margin: 102px auto 0; animation: zoom 2s }
  strong { display: block; margin: 15px 0; font-size: 18px; line-height: 1 }
  button { position: relative; display: inline-flex; gap: 5px; align-items: center; font: 700 14px/1 'Playfair Display',serif; margin-top: 20px; padding: 7.5px 8px; color: white; background: var(--ink); border: 2px solid #fff; border-radius: 8px; cursor: pointer; animation: bounce .75s cubic-bezier(.215,.61,.355,1) }
  button::after { content:''; position:absolute; inset:-7px 0 }
  .hero:focus { outline:none }
  .hero { background-image: var(--land); padding: 22svh 24px 0 }
  .hero div { animation: zoom 1.25s 4s backwards }
  .hero h1 { font: 48px/1.25 var(--script); margin: 15px auto }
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
