<script lang="ts">
  import '@fontsource/playfair-display/latin-500.css';
  import '@fontsource/great-vibes/latin-400.css';
  import { onMount, tick, untrack } from 'svelte';
  import type { ThemeProps } from '../contract';
  import type { ArtSundaSettings } from '../art-sunda/manifest';
  import Details from '../art-sunda/Details.svelte';
  import Lower from '../art-sunda/Lower.svelte';
  import Audio from '$lib/components/invitation/Audio.svelte';

  let { invitation, settings, mode, skipCover = false }: ThemeProps<ArtSundaSettings> = $props();
  let opened = $state(untrack(() => skipCover));
  let playing = $state(false);
  let ready = $state(false);
  let film = $state<HTMLVideoElement>();
  let audio = $state<ReturnType<typeof Audio>>();
  let intro = $state<HTMLElement>();
  let details = $derived(invitation.editorDetails);
  let title = $derived(details?.headline || invitation.title);
  let failed = $state('');
  const crest = '/themes/art-sunda-blue/bloom.svg';

  onMount(() => {
    ready = true;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => { if (reduce.matches) playing = false; };
    reduce.addEventListener('change', stop);
    return () => reduce.removeEventListener('change', stop);
  });

  async function open() {
    opened = true;
    playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    void audio?.play();
    await tick();
    intro?.focus({preventScroll:true});
    window.scrollTo(0,0);
    if (film) void film.play().catch(() => playing = false);
  }

  function reveal(node: HTMLElement) {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('lit');
        observer.unobserve(entry.target);
      }
    });
    node.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }
</script>

<main class={{plain: !settings.ornaments}} style:--accent={settings.accentColor}>
  {#if invitation.audio}<Audio bind:this={audio} src={invitation.audio} />{/if}
  {#if !opened}
    <section class="lake" aria-label="Sampul">
      <div class="letter">
        <small>{details?.subheadline || 'Undangan Pernikahan'}</small>
        <h1>{title}</h1>
        {#if details?.dateBadge}<p>{details.dateBadge}</p>{/if}
        <div class="rule" aria-hidden="true">✦</div>
        <p>Kepada Yth.</p>
        <strong>{invitation.guestDisplayName}</strong>
        <button disabled={!ready} onclick={open}>Buka Undangan <span aria-hidden="true">→</span></button>
      </div>
    </section>
  {:else}
    <section class="lake" tabindex="-1" bind:this={intro} aria-label="Pembukaan">
      {#if playing}
        <video muted playsinline aria-hidden="true" poster="/themes/art-sunda-blue/cover.webp"
          src="/themes/art-sunda-blue/opening.mp4" bind:this={film}
          onended={() => playing = false} onerror={() => playing = false}></video>
        <button class="skip" onclick={() => playing = false}>Lewati</button>
      {:else}
        <div class="letter">
          {#if invitation.cover && failed !== invitation.cover.src}
            <img class="photo" src={invitation.cover.src} alt={invitation.cover.alt} onerror={(e) => failed = e.currentTarget.getAttribute('src') || ''} />
          {/if}
          <h1>{title}</h1>
          {#if details?.dateBadge}<p>{details.dateBadge}</p>{/if}
        </div>
      {/if}
    </section>
    <div class="chapters" {@attach reveal}>
      {#if details?.greeting || details?.quote}
        <section class="quote" data-reveal>
          {#if details.greeting}<p>{details.greeting}</p>{/if}
          {#if details.quote}<p>{details.quote}</p>{/if}
          {#if details.quoteSource}<small>{details.quoteSource}</small>{/if}
        </section>
      {/if}
      <Details {invitation} {crest} />
      <Lower {invitation} {crest} interactive={mode === 'public'} />
    </div>
  {/if}
</main>

<style>
  main {
    --script:'Great Vibes',cursive;
    --gold:#f2d39b;
    --ink:#fff4de;
    --surface-ink:#10243c;
    --paper-bg:#081523;
    --paper:url('/themes/art-sunda-blue/cover.webp');
    --land:var(--paper);
    --floral:url('/themes/art-sunda-blue/sapphire-ornament.webp');
    --story-bg:#081523;
    --story-card:#102239ed;
    --glass-bg:#081523d9;
    --field-bg:#0a192c;
    --field-text:#fff4de;
    --field-border:#8092a5;
    --note-bg:#081523;
    background:#06101e; color:var(--ink); text-align:center;
    font:500 16px/1.6 'Playfair Display',Georgia,serif; overflow-wrap:anywhere;
  }
  main :global(*) {box-sizing:border-box}
  main :global(:focus-visible) {outline:3px solid var(--accent);outline-offset:3px}
  main.plain {--floral:none}
  .lake,.chapters {max-width:480px;margin:auto}
  .lake {min-height:100svh;position:relative;display:grid;place-items:center;background:var(--paper) center/cover no-repeat;padding:19svh 8% 32svh;isolation:isolate}
  .lake:focus {outline:none}
  .letter {width:100%;min-width:0;text-shadow:0 2px 10px #000}
  small {font:500 11px/1.7 system-ui;letter-spacing:.22em;text-transform:uppercase;color:var(--gold)}
  h1 {font:400 clamp(42px,12vw,60px)/1.18 var(--script);margin:14px 0 4px}
  p {margin:0;font-size:14px;letter-spacing:.04em}
  strong {display:block;font-size:20px;font-weight:500;margin:4px 0 22px}
  .rule {display:flex;align-items:center;justify-content:center;gap:12px;color:var(--gold);margin:18px auto}
  .rule::before,.rule::after {content:'';height:1px;width:55px;background:linear-gradient(90deg,transparent,#d4ae72)}
  .rule::after {transform:rotate(180deg)}
  button {border:1px solid #ffe3b0;background:linear-gradient(110deg,#ffe8be,#dfb471);color:#101c2d;min-height:46px;padding:0 24px;border-radius:50px;cursor:pointer;font:600 14px Georgia,serif;box-shadow:0 6px 24px #0005}
  button span {margin-left:10px}
  video {position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
  .skip {position:absolute;bottom:22px;background:#05101cd9;color:var(--gold)}
  .photo {display:block;width:min(70%,24svh);aspect-ratio:4/5;object-fit:cover;object-position:center 25%;border-radius:50% 50% 12px 12px;border:1px solid var(--gold);padding:5px;margin:0 auto 20px}
  .quote {padding:52px 32px;white-space:pre-line}
  .quote p {margin-bottom:16px}
  main :global(.music) {--ink:#132840}
  .chapters :global(.couple) {background:radial-gradient(ellipse at top,#183455,#071426 75%);padding:55px 28px}
  .chapters :global(.panel),.chapters :global(.card) {background:transparent;border:0;padding:0}
  .chapters :global(.crest),.chapters :global(.wayang) {width:84px;height:46px;margin:0 auto 22px}
  .plain :global(.crest),.plain :global(.wayang) {display:none}
  .chapters :global(.portrait) {aspect-ratio:4/5;width:63%;margin:32px auto 22px}
  .chapters :global(.portrait img) {border-radius:48% 48% 8px 8px;border:1px solid var(--gold);padding:5px}
  .chapters :global(.portrait::after) {inset:58% 28% -8% -16%;background-position:left bottom}
  .chapters :global(.and) {margin:22px 0;color:var(--gold);font:46px var(--script)}
  .chapters :global(.count) {padding:50px 18px;background:#10253d}
  .chapters :global(.timer strong) {color:var(--gold);margin-bottom:8px}
  .chapters :global(.events) {padding:54px 24px}
  .chapters :global(.backdrop) {opacity:.24}
  .chapters :global(.events article),.chapters :global(.arch) {border:1px solid #cba96f99;background:#081524ed;border-radius:12px;padding:36px 18px;box-shadow:inset 0 0 0 6px #102238}
  .chapters :global(.events h3) {color:var(--gold);margin:0 auto;font-size:22px}
  .chapters :global(.map),.chapters :global(.account button),.chapters :global(.controls button) {background:#214264;color:white}
  .chapters :global(.grid) {grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
  .chapters :global(.grid button:nth-child(3n+1)) {grid-column:1/-1;aspect-ratio:4/3}
  .chapters :global(dialog) {background:#0b1b2e}
  .chapters :global(.story ol) {border-left:1px solid var(--gold);margin-left:18px;padding:0 16px 0 22px}
  .chapters :global(.story li::before) {content:'✦';background:none;color:var(--gold);left:-39px}
  .chapters :global(footer) {background:linear-gradient(#07142750,#07142790),var(--paper) center/100% 100%;text-shadow:0 1px 6px black}
  .chapters :global(footer h2) {font:40px/1.2 var(--script);text-transform:none}
  @media(min-width:480px) {.lake {padding-inline:36px}}
  @media(prefers-reduced-motion:no-preference) {
    .letter,.chapters :global(.lit) {animation:arrive 1.1s ease-out backwards}
  }
  @keyframes arrive {from {opacity:0;transform:translateY(18px)}}
</style>
