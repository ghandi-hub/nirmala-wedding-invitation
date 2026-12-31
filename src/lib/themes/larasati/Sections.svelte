<script lang="ts">
  import Scene from './Scene.svelte';
  import { onMount } from 'svelte';
  import { countdown } from '$lib/domain/events';
  import type { InvitationViewModel } from '$lib/domain/invitations';
  import ResponseForm from '$lib/components/invitation/ResponseForm.svelte';

  let { invitation, interactive, ornaments }: { invitation: InvitationViewModel; interactive: boolean; ornaments: boolean } = $props();
  let events = $derived([...invitation.events].sort((a,b) => Date.parse(a.startsAt)-Date.parse(b.startsAt)));
  let target = $derived(invitation.editorDetails?.countdownTarget || events[0]?.startsAt);
  let now = $state<number | null>(null);
  let remaining = $derived(target && now !== null ? countdown(target, now) : null);
  let selected = $state(0);
  let galleryDialog = $state<HTMLDialogElement>();
  let active = $derived(invitation.gallery[selected] ?? invitation.gallery[0]);
  let chapter = $state(0);
  let story = $derived(invitation.stories[chapter] ?? invitation.stories[0]);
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

{#if story}
  <section class="story">
    <Scene scene="story" {ornaments} />
    <h2 data-reveal>Our Story</h2>
    {#key story}
      <article aria-live="polite">
        {#if story.photo}<img src={story.photo.src} alt="" loading="lazy" />{/if}
        <div class="paper">
          <h3>{story.title}</h3>
          {#if story.occurredOn}<time datetime={story.occurredOn}>{new Intl.DateTimeFormat('id-ID',{dateStyle:'long',timeZone:'UTC'}).format(new Date(story.occurredOn + 'T00:00:00Z'))}</time>{/if}
          <p>{story.body}</p>
        </div>
      </article>
    {/key}
    {#if invitation.stories.length > 1}
      <div class="dots">
        {#each invitation.stories as item, i (i)}
          <button type="button" aria-label={item.title} aria-pressed={story === item} onclick={() => chapter = i}></button>
        {/each}
      </div>
    {/if}
  </section>
{/if}

{#if invitation.editorDetails?.quote}
  <section class="quote">
    <Scene scene="quote" {ornaments} />
    <div data-reveal><p>{invitation.editorDetails.quote}</p>
      {#if invitation.editorDetails.quoteSource}<strong>{invitation.editorDetails.quoteSource}</strong>{/if}
    </div>
  </section>
{/if}

<section class="couple">
  <h2 data-reveal>The Bride &amp; Groom</h2>
  <p>{invitation.editorDetails?.greeting || 'Dengan penuh syukur, kami mengundang Anda untuk merayakan hari pernikahan kami.'}</p>
  {#each invitation.couple as person, i (i)}
    <article data-reveal>
      {#if person.photo}
        <div class="portrait">
          <img src={person.photo.src} alt={person.photo.alt} loading="lazy" />
          <Scene scene="person" {ornaments} />
        </div>
      {/if}
      <h3>{person.fullName || person.displayName}</h3>
      {#if person.familyText}<p>{person.familyText}</p>{/if}
      {#if person.profile}<p>{person.profile}</p>{/if}
    </article>
    {#if i === 0}<div class="amp" aria-hidden="true">&amp;</div>{/if}
  {/each}
</section>

  {#if target}
    <section class="countdown" data-reveal>
      <Scene scene="date" {ornaments} />
      <h2>Hari Yang Ditunggu</h2>
      <div class="count-frame">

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


{#if events.length}
  <section class="events">
    <h2 data-reveal>It’s Wedding Day</h2>
    <p>Kami menanti kehadiran Anda di hari bahagia kami.</p>
    {#if ornaments}<img class="divider" src="/themes/larasati/orn-30-min.png" loading="lazy" alt="" />{/if}
    <p>{date(events[0].startsAt,events[0].timeZone)}</p>
    {#each events as event, index (index)}
      <article class="event">
        <div class={['frame', { mirror: index % 2 !== 0 }]}><Scene scene="event" {ornaments} /></div>
        <div class="info" data-reveal>
        <h3>{event.title}</h3>
        <p>{date(event.startsAt,event.timeZone)}</p>
        <p>{time(event.startsAt,event.timeZone)}{#if event.endsAt} – {time(event.endsAt,event.timeZone)}{/if}</p>

        <strong>{event.venue}</strong><p>{event.address}</p>
        {#if event.mapUrl}
          <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- Validated map URL. -->
          <a class="action" href={event.mapUrl} target="_blank" rel="noopener noreferrer">Lihat lokasi</a>
        {/if}

        </div>
      </article>
    {/each}
  </section>
{/if}
  {#if invitation.rsvp.enabled}
    <section class="forms" data-reveal>
      <Scene scene="rsvp" {ornaments} />
      <h2>RSVP</h2>
      <ResponseForm {invitation} {interactive} kind="rsvp" />
    </section>
  {/if}

{#if invitation.gallery.length}
  <section class="gallery">
    <Scene scene="gallery" {ornaments} />
    <h2 data-reveal>Portraits of Us</h2>
    {#if active}
      <button class="featured" type="button" aria-label="Lihat foto" onclick={() => galleryDialog?.showModal()}>
        <img src={active.src} alt={active.alt} loading="lazy" />
      </button>
    {/if}
      <div class="thumbnails" aria-label="Pilih foto">
        {#each invitation.gallery as photo, index (index)}
          <button type="button" aria-label={'Pilih foto ' + (index+1)} aria-pressed={active === photo} onclick={() => selected = index}>
            <img src={photo.src} alt={photo.alt} loading="lazy" />
          </button>
        {/each}
      </div>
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

  {#if invitation.gifts.length}
    <section class="gift" data-reveal>
      <Scene scene="gift" {ornaments} />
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
    <section class="wish" data-reveal>
      <Scene scene="wish" {ornaments} />
      <h2>Ucapan &amp; Doa</h2>
      <ResponseForm {invitation} {interactive} kind="wish" />
      {#each invitation.wishes.approved as wish, index (index)}
        <blockquote><strong>{wish.displayName}</strong><p>{wish.body}</p></blockquote>
      {/each}
    </section>
  {/if}
  {#if invitation.closingText}<p class="closing" data-reveal>{invitation.closingText}</p>{/if}
<style>
  section,.closing {isolation:isolate;position:relative;overflow:clip;padding:10cqw 0;background:#faefe6 url('/themes/larasati/texture-min.png') center/100% auto}
  section > :global(:not(.scene)),.info {position:relative}
  h2,h3,p,blockquote {margin:0}
  h2,.amp,.event h3,.couple h3 {font:400 15cqw/1.2 var(--script);color:var(--ink);text-wrap:balance}
  h2 {margin:0 4% 5cqw}
  h3 {font-size:1.15em}
  p {white-space:pre-line}
  button,.action {display:inline-block;cursor:pointer;background:#613947;border:0;color:#fff9ef;font:inherit;padding:11px 19px;border-radius:40px;min-height:44px;text-decoration:none}
  :is(button,a):focus-visible {outline:3px solid #916111;outline-offset:3px}
  .story {min-height:178cqw;background:linear-gradient(#f3e4d8,#faefe6)}
  .story article {width:76%;margin:9cqw auto 3cqw}
  .story img,.featured img,.thumbnails img {width:100%;height:100%;object-fit:cover;display:block;border-radius:12px}
  .story img {aspect-ratio:1.25;height:auto}
  .paper {margin-top:5cqw;padding:4cqw;background:#ecdfbd;border-radius:14px}
  .dots button {width:36px;background:transparent;padding:0}
  .dots button::after {content:'';display:inline-block;border:1px solid #613947;width:8px;height:8px;border-radius:50%}
  .dots [aria-pressed=true]::after {background:#613947}
  .quote {padding:55cqw 22% 43cqw;min-height:146cqw;display:grid;place-items:center}
  .couple p {margin:2cqw 10%}
  .portrait {position:relative;aspect-ratio:390/505;margin:10cqw auto 5cqw}
  .portrait img {position:absolute;inset:6% 11.5% 0;width:77%;height:94%;object-fit:cover;mask:url('/themes/larasati/orn-mask-min.png') center/100% 100% no-repeat}
  .couple h3,.event h3 {font-size:10cqw;margin:0 5%}
  .amp {margin:15cqw 0}
  .countdown {min-height:184cqw;padding:28cqw 0 0}
  .countdown h2 {font-size:14cqw}
  .count-frame {height:102cqw;display:grid;place-items:center}
  .units {display:grid;grid-template-columns:repeat(2,1fr);width:48%;row-gap:6cqw}
  .units strong,.units span {display:block}
  .units strong {font:400 10cqw/1.25 var(--script);color:var(--ink)}
  .units span {font-size:clamp(13px,4cqw,18px)}
  .countdown a {margin-top:5cqw}
  .events p {margin:2cqw 10%}
  .divider {width:42%;display:block;margin:6cqw auto}
  .event {min-height:188cqw;padding:59cqw 21% 43cqw;margin-top:7cqw;display:grid;align-items:center}
  .event p {margin:1cqw 0}
  .event .info {background:radial-gradient(ellipse,#fff6e8aa,transparent 75%)}
  .event a {margin-top:4cqw}
  .frame {position:absolute;inset:0;overflow:clip;background:url('/themes/larasati/bg-overlay-min.png') center/cover}
  .info {text-shadow:0 0 5px #fff9ef}
  .mirror {transform:scaleX(-1)}
  .forms {padding:43cqw 17% 29cqw;min-height:159cqw}
  .gallery {padding:15cqw 0 10cqw}
  .featured {background:none;width:61%;height:82cqw;padding:0;margin:18cqw auto 9cqw;display:block}
  .thumbnails {display:flex;overflow:auto;gap:2cqw;padding:0 4cqw 3cqw;scroll-snap-type:x proximity}
  .thumbnails button {flex:none;padding:4px;width:30cqw;height:38cqw;border-radius:14px;background:#fff;scroll-snap-align:center}
  .thumbnails [aria-pressed=true] {background:#613947}
  dialog {max-width:94%;padding:12px;border:1px solid #a48250;background:#fff8ed;color:var(--ink)}
  dialog::backdrop {background:#21160bcc}
  dialog img {max-width:100%;max-height:70svh;object-fit:contain}
  .dialog-controls {display:flex;align-items:center;justify-content:space-between;gap:6px}
  .gift,.wish,.closing {padding:10cqw 9%}
  .gift article,blockquote {padding:5cqw;border-bottom:1px solid #c4a780;background:#fff9efba}
  .gift button {margin-top:3cqw}
  blockquote {text-align:left;margin:3cqw 0}
  .closing {padding:22cqw 12%;text-wrap:balance}
</style>
