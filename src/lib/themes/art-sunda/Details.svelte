<script lang="ts">
	import { onMount } from 'svelte';
	import { countdown } from '$lib/domain/events';
	import type { InvitationViewModel } from '$lib/domain/invitations';

	let { invitation, crest = '/themes/art-sunda/wayang.png' }: { invitation: InvitationViewModel; crest?: string } = $props();
	let events = $derived([...invitation.events].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)));
	let first = $derived(events[0]);
	let photos = $derived(invitation.gallery.length ? invitation.gallery : invitation.cover ? [invitation.cover] : []);
	let paused = $state(false);
	let now = $state<number | null>(null);
	let target = $derived(invitation.editorDetails?.countdownTarget || first?.startsAt);
	let remaining = $derived(target && now !== null ? countdown(target, now) : null);

	onMount(() => {
		now = Date.now();
		const timer = window.setInterval(() => { now = Date.now(); }, 1000);
		return () => window.clearInterval(timer);
	});

	function dateLabel(iso: string, timeZone: string) {
		return new Intl.DateTimeFormat('id-ID', { timeZone, dateStyle: 'full' }).format(Date.parse(iso));
	}

	function clockLabel(iso: string, timeZone: string) {
		return new Intl.DateTimeFormat('id-ID', {
			timeZone, hour: '2-digit', minute: '2-digit', timeZoneName: 'short', hourCycle: 'h23'
		}).format(Date.parse(iso));
	}
</script>

{#snippet pin()}
	<svg viewBox="0 0 24 32" aria-hidden="true" width="30" height="40" fill="currentColor">
		<path fill-rule="evenodd" d="M12 0A12 12 0 0 0 0 12C0 18 12 32 12 32S24 18 24 12A12 12 0 0 0 12 0ZM12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10Z" />
	</svg>
{/snippet}

<section class="couple" aria-label="Mempelai">
	<div class="panel">
		<img class="crest" src={crest} alt="" loading="lazy" width="110" height="110" />
		<h2 data-reveal="zoom">We Are<br />Getting Married!</h2>
		<p class="intro" data-reveal>Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Atas kehadiran dan doa restunya kami ucapkan terima kasih.</p>
		{#each invitation.couple as person, i (i)}
			{#if i}<span class="and" aria-hidden="true">&amp;</span>{/if}
			<div data-reveal>
				{#if person.photo}
					<div class="portrait">
						<img loading="lazy" src={person.photo.src} alt={person.photo.alt} width={person.photo.width} height={person.photo.height} />
					</div>
				{/if}
				<h3>{person.displayName}</h3>
				{#if person.fullName}<p class="full">{person.fullName}</p>{/if}
				{#if person.familyText}<p class="bio">{person.familyText}</p>{/if}
				{#if person.profile}<p class="bio">{person.profile}</p>{/if}
			</div>
		{/each}
	</div>
</section>

{#if target}
	<section class="count" aria-label="Hitung mundur">
		{#if photos.length}
			<div class="strip" data-reveal="zoom">
				{#if photos.length > 2}
					<button type="button" aria-label={paused ? 'Putar tayangan foto' : 'Jeda tayangan foto'} onclick={() => paused = !paused}>{paused ? '▶' : 'Ⅱ'}</button>
				{/if}
				<div class={['track', {moving: photos.length > 2, paused}]} style:animation-duration={photos.length * 5 + 's'}>
					{#each photos.length > 2 ? [1, 2] : [1] as copy (copy)}
						<div class="group">
							{#each photos as photo, i (i)}
								<img loading="lazy" alt="" src={photo.src} width={photo.width} height={photo.height} />
							{/each}
						</div>
					{/each}
				</div>
			</div>
		{/if}
		<h2 data-reveal="zoom"><span>Count</span>Down</h2>
		<div role="timer" class="timer" aria-label="Waktu menuju acara">
			{#each [['Hari', remaining?.days], ['Jam', remaining?.hours], ['Min', remaining?.minutes], ['Det', remaining?.seconds]] as unit (unit[0])}
				<div><strong>{unit[1] ?? '–'}</strong>{unit[0]}</div>
			{/each}
		</div>
		<p data-reveal>Di antara tanda kebesaran-Nya, Dia menciptakan pasangan bagimu agar kamu menemukan ketenteraman dan menjadikan di antara kalian rasa kasih dan sayang.</p>
		<p class="verse">Ar-Rum Ayat 21</p>
		{#if first?.calendarUrl}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- Validated external calendar or root-relative ICS download. -->
			<a class="calendar" href={first.calendarUrl} rel="noopener noreferrer" target="_blank">
				<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
					<path d="M2 3H14V14H2ZM2 6H14M5 1V5M11 1V5M4 9H6M7 9H9M10 9H12M4 12H6M7 12H9M10 12H12"/>
				</svg>
				Save the Date
			</a>
		{/if}
	</section>
{/if}

{#if events.length}
<section class="events" aria-label="Jadwal pernikahan">
	{#if invitation.cover}
		<img class="backdrop" loading="lazy" src={invitation.cover.src} alt="" width={invitation.cover.width} height={invitation.cover.height} />
	{/if}
	<h2 data-reveal>Wedding Event</h2>
	<p class="intro" data-reveal>Dengan mengucap puji dan syukur kepada Tuhan, kami bermaksud mengundang Anda untuk dapat menghadiri acara pernikahan kami yang akan dilaksanakan pada</p>
	{#each events as event, i (i)}
		<article data-reveal="zoom">
			<div class="card">
				<img class="crest" src={crest} alt="" loading="lazy" width="95" height="95" />
				<h3>{event.title}</h3>
				<div class="divider" aria-hidden="true">♥</div>
				<time datetime={event.startsAt}>{dateLabel(event.startsAt, event.timeZone)}</time>
				<p class="time">{clockLabel(event.startsAt, event.timeZone)} – {event.endsAt ? clockLabel(event.endsAt, event.timeZone) : 'Selesai'}</p>
				<div class="pin">{@render pin()}</div>
				<p class="venue">{event.venue}</p>
				<p class="address">{event.address}</p>
				{#if event.mapUrl}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- Validated external HTTPS map. -->
					<a class="map" href={event.mapUrl} target="_blank" rel="noopener noreferrer" aria-label={'Google Map – ' + event.title}>
						{@render pin()} Google Map
					</a>
				{/if}
			</div>
		</article>
	{/each}
</section>
{/if}

<style>
	section { text-align: center; overflow-wrap: anywhere; color: var(--ink); }
	h2, h3, p { margin: 0; }
	.couple { padding: 64px 15px; background: var(--land) center top / 100% auto repeat-y; }
	.panel { padding: 20px 12px 88px; background: var(--card-bg, #fffcf8cc); border: 3px solid var(--ink); border-radius: 25px; }
	.crest { display: block; margin: auto; object-fit: contain; }
	.panel h2 { font: 400 36px/1.3 var(--script); margin: 4px auto 18px; }
	.intro { font-size: 12px; line-height: 1.65; margin: 0 auto 20px; max-width: 355px; }
	.portrait { width: 54%; margin: auto; aspect-ratio: 176/305; position: relative; }
	.portrait img { box-sizing: border-box; display: block; width: 100%; height: 100%; object-fit: cover; border-radius: 999px; border: 3px solid var(--ink); box-shadow: 4px 4px 8px #36251e66; }
	.portrait::after { content: ''; position: absolute; inset: 60% -20% 0; background: var(--floral) center bottom / contain no-repeat; }
	.panel h3 { font: 400 47px/1.15 var(--script); margin-top: 6px; }
	.full { font-size: 20px; }
	.bio, .time, .address { font: 13px/1.45 system-ui, sans-serif; letter-spacing: .025em; margin: 4px auto; white-space: pre-line; }
	.bio { max-width: 27ch; }
	.and { display: block; font-size: 52px; margin: 50px 0; }
	.count { padding: 110px 10px; background-color: var(--surface-ink, var(--ink)); color: #fff; }
	.strip { position: relative; overflow: hidden; height: 114px; }
	button { position: absolute; bottom: 0; right: 0; z-index: 1; width: 44px; height: 44px; border: 0; background: #0008; color: #fff; cursor: pointer; }
	@media (prefers-reduced-motion: reduce) { button { display: none; } }
	.track, .group { display: flex; height: 100%; }
	.group { flex: none; }
  .group:only-child { min-width: 100%; }
	.group img { width: min(185px, 46vw); flex-grow: 1; height: 100%; object-fit: cover; object-position: center 20%; border-right: 2px solid var(--ink); }
	@media (prefers-reduced-motion: no-preference) {
		.moving { animation: slideBoth linear infinite; }
		.paused, .strip:hover .moving { animation-play-state: paused; }
	}

	.track { width: max-content; min-width: 100%; }
	@keyframes slideBoth { to { transform: translateX(-50%); } }
	.count h2 { font: 36px/1 Georgia, serif; margin: 18px 0 30px; padding-left: 58px; }
	.count h2 span { display: block; font: 40px/1 var(--script); margin: 0 128px -20px 0; }
	.timer { display: flex; font-size: 14px; margin-bottom: 20px; }
	.timer div { flex: 1; position: relative; }
	.timer strong { display: block; font-size: 24px; line-height: 1; }
	.timer div + div::before { position: absolute; content: ':'; font-size: 25px; left: 0; top: -8px; }
	.count p { font-size: 12px; line-height: 1.2; max-width: 320px; margin: auto; }
	.count .verse { margin: 12px auto 8px; }
	a { display: inline-flex; gap: 8px; align-items: center; text-decoration: none; color: #fff; font: 600 13px/1.2 system-ui, sans-serif; position: relative; }
	a::after { content: ''; position: absolute; inset: -7px 0; }
	a:focus-visible { outline: 3px solid currentColor; outline-offset: 3px; }
	.calendar { border-block: 2px solid; padding: 6px; text-transform: uppercase; font-family: inherit; }
	.events { position: relative; isolation: isolate; padding: 18px 25px 36px; background: var(--surface-ink, var(--ink)); color: white; }
	.backdrop { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -1; opacity: .5; }
	.events h2 { font-size: 30px; }
	.events .intro { font-style: italic; margin: 15px auto 58px; text-shadow: 0 1px 4px #000; }
	article { background: var(--paper) center / cover; padding: 15px; border: 3px solid var(--ink); border-radius: 999px; color: var(--ink); }
	article + article { margin-top: 34px; }
	.card { background: var(--card-bg, #fffbf1ea); border: 3px solid var(--ink); border-radius: inherit; padding: 50px 12px; }
	.card h3 { text-transform: uppercase; font: 26px/1.35 Georgia, serif; margin: 20px auto 0; max-width: 12ch; }
	.divider { display: flex; align-items: center; gap: 16px; font-size: 23px; margin-bottom: 19px; }
	.divider::before, .divider::after { content: ''; flex: 1; height: 2px; background: currentColor; }
	time, .venue { font: 15px/1.4 Georgia, serif; text-transform: uppercase; }
	.pin { margin: 28px auto 22px; }
	.map { padding: 9px 18px; border-radius: 22px; background: var(--surface-ink, var(--ink)); margin-top: 14px; }
	.map svg { width: 10px; height: 13px; }
	.map:focus-visible { outline-color: var(--ink); }
</style>
