<script lang="ts">
  import Artwork from './Artwork.svelte';
  import Monogram from './Monogram.svelte';
  import { onMount } from 'svelte';
  import { countdown } from '$lib/domain/events';
  import type { InvitationViewModel } from '$lib/domain/invitations';
  import ResponseForm from '$lib/components/invitation/ResponseForm.svelte';

  let { invitation, interactive, ornaments }: { invitation: InvitationViewModel; interactive: boolean; ornaments: boolean } = $props();
  const base = '/themes/anselma/source/';
  let events = $derived([...invitation.events].sort((a,b) => Date.parse(a.startsAt)-Date.parse(b.startsAt)));
  let target = $derived(invitation.editorDetails?.countdownTarget || events[0]?.startsAt);
  let now = $state<number | null>(null);
  let remaining = $derived(target && now !== null ? countdown(target, now) : null);
  let names = $derived(invitation.couple.map(person => person.displayName.trim()));
  let hashtag = $derived(names.map(name => name.replace(/[^\p{L}\p{M}\p{N}]/gu, '')).join(''));
  let selected = $state(0);
  let galleryDialog = $state<HTMLDialogElement>();
  let active = $derived(invitation.gallery[selected]);
  let notice = $state('');

  onMount(() => {
    now = Date.now();
    const interval = setInterval(() => now = Date.now(), 1000);
    return () => clearInterval(interval);
  });

  function date(value: string, zone: string) {
    return new Intl.DateTimeFormat('id-ID', {dateStyle:'full', timeZone:zone}).format(new Date(value));
  }
  function time(value: string, zone: string) {
    return new Intl.DateTimeFormat('id-ID', {hour:'2-digit', minute:'2-digit', timeZone:zone, timeZoneName:'short'}).format(new Date(value));
  }
  function move(delta: number) {
    selected = (selected + delta + invitation.gallery.length) % invitation.gallery.length;
  }
  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); notice = 'Berhasil disalin.'; }
    catch { notice = 'Silakan salin nomor secara manual.'; }
  }
</script>

{#snippet ornament(file: string, className: string)}
  <img class={className} src={base + file} alt="" loading="lazy" />
{/snippet}

<div class="pages">
  <section class="intro" data-reveal>
    <h2>{invitation.editorDetails?.greeting || 'Hari bahagia kami'}</h2>
    {#if !invitation.editorDetails?.greeting}<p>Kami mengundang Anda untuk hadir dan berbagi kebahagiaan di hari pernikahan kami.</p>{/if}
  </section>

  <section class="couple" aria-label="Mempelai">
    {#each invitation.couple as person, index (index)}
      <article class="person" data-reveal>
        <h2>{person.displayName}</h2>
        {@render ornament('Orn-cp.png', 'line')}
        {#if person.photo}
          <div class={['portrait',{flip:index===0}]}>
            <Artwork scene="person" photo={person.photo} {ornaments} />
          </div>
        {/if}
        {#if person.fullName}<h3>{person.fullName}</h3>{/if}
        {#if person.familyText}<p>{person.familyText}</p>{/if}
        {#if person.profile}<p>{person.profile}</p>{/if}
      </article>
      {#if index === 0}<div class="amp" aria-hidden="true">&amp;</div>{/if}
    {/each}
  </section>

  {#if invitation.editorDetails?.quote}
    <section class="quote-frame">
      <Artwork scene="quote" {ornaments} />
      <p>{invitation.editorDetails.quote}</p>
      {#if invitation.editorDetails.quoteSource}<small>{invitation.editorDetails.quoteSource}</small>{/if}
    </section>
  {/if}

  {#if invitation.stories.length}
    <section class="stories">
      <h2 data-reveal>Our Story</h2>
      <ol>
        {#each invitation.stories as story, index (index)}
          <li data-reveal>
            <article class="story-card">
              {#if story.photo}<img src={story.photo.src} alt="" loading="lazy" />{/if}
              <div>
                {#if story.occurredOn}<time datetime={story.occurredOn}>{new Intl.DateTimeFormat('id-ID',{dateStyle:'long',timeZone:'UTC'}).format(new Date(story.occurredOn + 'T00:00:00Z'))}</time>{/if}
                <h3>{story.title}</h3><p>{story.body}</p>
              </div>
            </article>
          </li>
        {/each}
      </ol>
    </section>
  {/if}

  {#if invitation.gallery.length}
    <section class="portraits">
      <h2 data-reveal>Portraits of Us</h2>
      <div class="featured" data-reveal>
        {#if active}
          <img class="featured-photo" src={active.src} alt={active.alt} loading="lazy" />

          {#if ornaments}
            <div class="gallery-trim left" aria-hidden="true">
              <img class="tassel" src={base + 'Orn-30.png'} alt="" />
              <img class="stem" src={base + 'Orn-27.png'} alt="" />
              <img class="bloom" src={base + 'Orn-28.png'} alt="" />
              <img class="leaf" src={base + 'Orn-23.png'} alt="" />
              <img class="bud" src={base + 'Orn-26.png'} alt="" />
              <img class="small-bloom" src={base + 'Orn-29.png'} alt="" />
            </div>
            <div class="gallery-trim right" aria-hidden="true">
              <img class="tassel" src={base + 'Orn-30.png'} alt="" />
              <img class="stem" src={base + 'Orn-27.png'} alt="" />
              <img class="bloom" src={base + 'Orn-28.png'} alt="" />
              <img class="leaf" src={base + 'Orn-23.png'} alt="" />
              <img class="bud" src={base + 'Orn-26.png'} alt="" />
              <img class="small-bloom" src={base + 'Orn-29.png'} alt="" />
            </div>
          {/if}
        {/if}
      </div>
      <div class="thumbnails" aria-label="Pilih foto">
        {#each invitation.gallery as photo, index (index)}
          <button type="button" aria-label={'Pilih foto ' + (index+1)} aria-pressed={selected === index} onclick={() => selected = index}>
            <img src={photo.src} alt={photo.alt} loading="lazy" />
          </button>
        {/each}
      </div>
      <button class="view" type="button" onclick={() => galleryDialog?.showModal()}>Lihat foto</button>
      <dialog bind:this={galleryDialog} aria-label="Galeri foto" onkeydown={e => {if(e.key === 'ArrowRight') move(1); if(e.key === 'ArrowLeft') move(-1);}}>
        {#if active}<img src={active.src} alt={active.alt} />{/if}
        <div class="dialog-controls">
          <button type="button" onclick={() => move(-1)} aria-label="Sebelumnya">‹</button>
          <span>{selected+1} / {invitation.gallery.length}</span>
          <button type="button" onclick={() => move(1)} aria-label="Selanjutnya">›</button>
          <button type="button" onclick={() => galleryDialog?.close()}>Tutup</button>
        </div>
      </dialog>
    </section>
  {/if}

  {#if target}
    <section class="countdown" data-reveal>
      <h2>Countdown</h2>
      <div class="count-frame">
        <Artwork scene="date" {ornaments} />
        <div class="units" role="timer" aria-label="Waktu menuju acara">
          {#each [['Hari',remaining?.days],['Jam',remaining?.hours],['Menit',remaining?.minutes],['Detik',remaining?.seconds]] as unit (unit[0])}
            <div><strong>{unit[1] ?? '–'}</strong><span>{unit[0]}</span></div>
          {/each}
        </div>
      </div>
      {#if events[0]?.calendarUrl}
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- Validated calendar URL. -->
        <a class="action" href={events[0].calendarUrl} target="_blank" rel="noopener noreferrer">Tambah ke kalender</a>
      {/if}
    </section>
  {/if}

  <section class="events">
    <h2 data-reveal>It’s Wedding Day</h2>
    {#each events as event, index (index)}
      <article class="event">
        <Artwork scene="event" {ornaments} />
        <h3>{event.title}</h3>
        <p>{date(event.startsAt,event.timeZone)}</p>
        <p>{time(event.startsAt,event.timeZone)}{#if event.endsAt} – {time(event.endsAt,event.timeZone)}{/if}</p>
        <div class="divider" aria-hidden="true">✦</div>
        <strong>{event.venue}</strong><p>{event.address}</p>
        {#if event.mapUrl}
          <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- Validated map URL. -->
          <a class="action" href={event.mapUrl} target="_blank" rel="noopener noreferrer">Lihat lokasi</a>
        {/if}
      </article>
    {/each}
  </section>

  {#if invitation.rsvp.enabled}
    <section class="forms" data-reveal>
      <h2>RSVP</h2>
      <ResponseForm {invitation} {interactive} kind="rsvp" />
    </section>
  {/if}
  {#if invitation.gifts.length}
    <section class="gift" data-reveal>
      <h2>Wedding Gift</h2>
      {#each invitation.gifts as gift, index (index)}
        <article><h3>{gift.provider}</h3><p>{gift.accountNumber}</p><p>{gift.accountName}</p>
          <button type="button" onclick={() => copy(gift.accountNumber)}>Salin {gift.type === 'address' ? 'alamat' : 'nomor'}</button>
        </article>
      {/each}
      <p role="status">{notice}</p>
    </section>
  {/if}
  {#if invitation.wishes.enabled}
    <section class="forms" data-reveal>
      <h2>Ucapan &amp; Doa</h2>
      <ResponseForm {invitation} {interactive} kind="wish" />
      {#each invitation.wishes.approved as wish, index (index)}
        <blockquote><strong>{wish.displayName}</strong><p>{wish.body}</p></blockquote>
      {/each}
    </section>
  {/if}
  {#if invitation.closingText}<p class="closing" data-reveal>{invitation.closingText}</p>{/if}
  <footer>
    <Artwork scene="end" {ornaments} />
    <div class="signature" data-reveal>
      <Monogram couple={invitation.couple} {ornaments} />
      <p>Wedding Invitation</p>
      <h2><span>{names[0]}</span><span class="join">&amp;</span><span>{names[1]}</span></h2>
      {#if hashtag}<p>#{hashtag}InLove</p>{/if}
    </div>
  </footer>
</div>

<style>
  .pages {background:#f6f2e8 url('/themes/anselma/source/texture-1.png') center top / 100% auto repeat-y;color:var(--ink)}
  section,footer {padding:38px 22px;position:relative}
  h2 {font:400 clamp(36px,11vw,52px)/1.15 var(--script);margin:0 0 20px}
  h3 {font:600 19px Georgia,serif;margin:8px 0}
  p {margin:7px 0;white-space:pre-line}
  .intro {padding:16cqw 12% 7cqw;background:url('/themes/anselma/source/Orn-clip-2.png') left center / 15% auto no-repeat}
  .intro h2 {text-wrap:balance}
  .countdown .action {position:relative;margin-top:12cqw}
  .portraits h2 {position:relative;z-index:2}
  .person h2 {margin-top:8cqw}
  .quote-frame p {font-size:14px;line-height:1.8}
  .person h2 {margin-bottom:0}
  .portrait,.featured {position:relative;width:76%;aspect-ratio: 2/3;margin:18px auto 20px;isolation:isolate}
  .featured-photo {position:absolute;inset:5% 7% 4%;width:86%;height:91%;object-fit:cover;object-position:center 25%;border-radius:50% 50% 0 0 / 30% 30% 0 0}
  .amp {font:48px var(--script)}
  .stories {padding:52px 9%}
  ol {list-style:none;border-left:1px solid var(--ink);padding:0 0 0 16px;text-align:left;margin:25px 0 0 8px}
  li {position:relative;margin-bottom:20px}
  li::before {content:'';position:absolute;left:-22px;top:12px;width:10px;height:10px;border-radius:50%;background:var(--ink)}
  .story-card {overflow:hidden;position:relative;border-radius:15px;background:#fff9ef}
  .story-card img {display:block;width:100%;aspect-ratio:4/4.6;object-fit:cover;mask-image:linear-gradient(black 55%,transparent)}
  .story-card div {padding:16px}
  .story-card p {font-size:14px}
  .portraits {padding:45px 18px}
  .gallery-trim {position:absolute;top:0;bottom:0;width:47%;pointer-events:none}
  .gallery-trim.left {right:86%}
  .gallery-trim.right {left:86%}
  .gallery-trim img {position:absolute;object-fit:contain;max-width:none}

  .gallery-trim .stem {width:95%;height:48%;bottom:13%;left:5%;--duration:1.2s;--delay:.1s;--from:translateY(40px)}
  .gallery-trim .bloom {width:60%;height:26%;bottom:10%;right:0;--duration:1.3s;--delay:.2s;--from:scale(.6)}
  .gallery-trim .leaf {width:60%;height:32%;bottom:1%;left:10%;--duration:1.2s;--delay:.1s;--from:translateY(40px)}
  .gallery-trim .bud {width:34%;height:14%;bottom:0;right:0;--duration:1s;--delay:0s;--from:translateX(40px)}
  .gallery-trim .small-bloom {width:23%;height:9%;bottom:0;right:20%;--duration:1.2s;--delay:.1s;--from:scale(.6)}
  @media(prefers-reduced-motion:no-preference) {
    .featured:global(.visible) .gallery-trim img {
      animation:trim-in var(--duration,1.2s) ease var(--delay,0s) both;
    }
  }
  @keyframes trim-in {from {opacity:0;transform:var(--from)} to {opacity:1;transform:none}}
  .thumbnails {display:flex;overflow-x:auto;gap:6px;padding:12px 0}
  .thumbnails button {padding:0;border:2px solid transparent;background:none;flex:0 0 25%;border-radius:5px;overflow:hidden}
  .thumbnails button[aria-pressed=true] {border-color:var(--ink)}
  .thumbnails img {display:block;width:100%;aspect-ratio:1;object-fit:cover}
  .countdown {padding:42px 20px}
  .units {width:72%;display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
  .units strong,.units span {display:block}
  .units strong {font-size:24px}
  .units span {font-size:11px}
  .divider {color:#a48250;margin:12px}
  button,.action {font:600 14px Georgia,serif;cursor:pointer;min-height:44px}
  .action,section button:not(.thumbnails button) {display:inline-flex;align-items:center;justify-content:center;background:#842d29;color:#fff8ed;border:0;border-radius:12px;padding:10px 18px;text-decoration:none;margin-top:10px}
  .forms,.gift {margin:18px 6%;padding:28px 20px;background:#fff8ed;border:1px solid #a48250;border-radius:12px}
  .gift article,blockquote {padding:12px;border-bottom:1px solid #c4a780}
  blockquote {text-align:left;margin:12px 0}
  dialog {max-width:92%;padding:12px;border:1px solid #a48250;background:#fff8ed;color:var(--ink)}
  dialog::backdrop {background:#21160bcc}
  dialog img {max-width:100%;max-height:70svh;object-fit:contain}
  .dialog-controls {display:flex;align-items:center;justify-content:space-between}
  :is(button,a):focus-visible {outline:3px solid #a48250;outline-offset:3px}

  .pages {color:#815837}
  h2,h3,.amp {color:var(--ink)}
  .couple {padding:0}
  .person {padding:16cqw 0 8cqw}
  .line {display:block;width:48%;margin:-3cqw auto 0}
  .portrait {width:100%;aspect-ratio:390/295;margin:35cqw auto 18cqw}
  .flip {transform:scaleX(-1)}
  .flip :global(.partner) {transform:scaleX(-1)}
  .person p,.person h3 {padding-inline:12%}
  .quote-frame,.event,.count-frame,footer {isolation:isolate;position:relative}
  .quote-frame :global(.art),.event :global(.art),.count-frame :global(.art),footer :global(.art) {z-index:-1}
  .quote-frame {min-height:140cqw;padding:46cqw 18% 64cqw}
  .featured {width:69%;margin:22cqw auto 8cqw;aspect-ratio: .68}
  .featured-photo {inset:0;width:100%;height:100%;border-radius:18px 18px 0 0;z-index:1}
  .gallery-trim.right {transform:scaleX(-1)}
  .gallery-trim .tassel {top:-20%;width:160%;left:-44%;height:84%;--duration:1.2s;--from:translateY(100px);--delay:.5s}
  .gallery-trim .stem,.gallery-trim .bloom {--from:translateX(100px);--delay:.5s}
  .gallery-trim .bloom {--delay:.7s}
  .gallery-trim .leaf {height:70%;width:150%;left:15%;bottom:24%}
  .gallery-trim .bud,.gallery-trim .small-bloom {--delay:.5s;--from:scale(.6)}
  .countdown {background:url('/themes/anselma/source/bg-sd.png') center/contain no-repeat}
  .count-frame {aspect-ratio:600/530;display:grid;place-items:center}
  .units {grid-template-columns:repeat(2,1fr);width:54%;gap:12px}
  .events {padding:18cqw 0 0}
  .event {display:flex;flex-direction:column;justify-content:center;align-items:center;min-height:148cqw;padding:42cqw 21% 16cqw;margin:38cqw 0 12cqw}
  .event p {line-height:1.2}
  .closing {padding:8cqw 10%;margin:0;text-wrap:balance}
  footer {overflow:hidden;padding:15cqw 9% 16cqw;background:#e8e6d9 url('/themes/anselma/source/bg-cover.png') center/cover}
  footer::before {content:'';position:absolute;inset:0;background:radial-gradient(ellipse,#f7f0deef 25%,#f6efdfb8 60%,#eee8d863)}
  .signature {position:relative;color:#875728}
  .signature p {font:400 5cqw/1.35 Lancelot,serif;margin:0}
  footer h2 {color:var(--ink);font:400 15cqw/1.22 var(--script);margin:6cqw 0;text-wrap:balance}
  footer h2 span {display:block}
  footer .join {font-size:10cqw;margin:4cqw 0}

  .story-card:has(img) div {position:relative;margin-top:-42%;background:linear-gradient(transparent,#fff9efed 57%);padding-top:24%}
  @media(prefers-reduced-motion:no-preference){
    .featured:global(.visible) .gallery-trim :is(.tassel,.bloom) {transform-origin:bottom center;animation:trim-in var(--duration) ease var(--delay) backwards,rock var(--sway,5s) ease-in-out infinite alternate}
    .gallery-trim .bloom {--sway:3s}
  }
  @keyframes rock {from {rotate:-3deg} to {rotate:3deg}}
</style>
