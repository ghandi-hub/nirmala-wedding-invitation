<script lang="ts">
	import type { InvitationViewModel } from '$lib/domain/invitations';

	let { invitation }: { invitation: InvitationViewModel } = $props();
	let dialog = $state<HTMLDialogElement>();
	let opened = $state(false);
	let selected = $state(0);
	let active = $derived(invitation.gallery[selected]);
	let copied = $state(-1);
	let copyNotice = $state('');
	let attending = $state(true);
	let rsvpNotice = $state('');
	let wishNotice = $state('');
	let closing = $derived(invitation.gallery[0] ?? invitation.cover);
	const demoNotice = 'Ini hanya pratinjau. Data tidak disimpan atau dikirim.';

	function advance(delta: number) {
		const count = invitation.gallery.length;
		selected = (selected + delta + count) % count;
	}

	async function copyAccount(index: number, account: string) {
		copied = index;
		copyNotice = '';
		try {
			await navigator.clipboard.writeText(account);
			if (copied === index) copyNotice = 'Nomor rekening disalin.';
		} catch {
			if (copied === index) copyNotice = 'Gagal menyalin. Pilih dan salin nomor di atas secara manual.';
		}
	}
</script>

{#snippet backdrop(photo: InvitationViewModel['cover'])}
	{#if photo}
		<img class="backdrop" src={photo.src} alt="" width={photo.width} height={photo.height} loading="lazy" />
	{/if}
{/snippet}

{#if invitation.gallery.length}
	<section class="gallery" aria-label="Galeri foto">
		<h2 data-reveal><i>Galeri</i> Foto</h2>
		<div class="grid">
			{#each invitation.gallery as photo, index (index)}
				<button type="button" data-reveal aria-label={'Buka foto ' + (index + 1)}
					onclick={() => { selected = index; opened = true; dialog?.showModal(); }}>
					<img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" />
				</button>
			{/each}
		</div>
		<dialog bind:this={dialog} onclose={() => opened = false} aria-label="Pratinjau foto"
			onkeydown={(event) => {
				if (event.key === 'ArrowRight') advance(1);
				if (event.key === 'ArrowLeft') advance(-1);
			}}>
			{#if opened && active}
				<img src={active.src} alt={active.alt} width={active.width} height={active.height} />
			{/if}
			<div class="controls">
				<button type="button" aria-label="Foto sebelumnya" onclick={() => advance(-1)}>‹</button>
				<span aria-live="polite">{selected + 1} / {invitation.gallery.length}</span>
				<button type="button" aria-label="Foto berikutnya" onclick={() => advance(1)}>›</button>
				<button type="button" aria-label="Tutup foto" onclick={() => dialog?.close()}>×</button>
			</div>
		</dialog>
	</section>
{/if}

{#if invitation.stories.length}
	<section class="story" aria-label="Kisah cinta">
		<div class="panorama"></div>
		<h2 data-reveal>Love Story</h2>
		<ol>
			{#each invitation.stories as story, index (index)}
				<li>
					<article data-reveal>
						{#if story.photo}
							<img src={story.photo.src} alt={story.photo.alt} width={story.photo.width}
								height={story.photo.height} loading="lazy" />
						{/if}
						<h3>{story.title}</h3>
						<p>{story.body}</p>
					</article>
				</li>
			{/each}
		</ol>
	</section>
{/if}

{#if invitation.gifts.length}
	<section class="gifts" aria-label="Hadiah pernikahan">
		{@render backdrop(invitation.gallery[2] ?? closing)}
		<div class="arch" data-reveal>
			<img class="wayang" src="/themes/art-sunda/wayang.png" alt="" width="84" height="84" loading="lazy" />
			<h2><i>Wedding</i> Gift</h2>
			<p>Tanpa mengurangi rasa hormat, bagi rekan dan sahabat yang ingin memberikan tanda kasih, dapat melalui nomor rekening di bawah ini.</p>
			{#each invitation.gifts as gift, index (index)}
				<div class="account">
					{gift.provider}<br />
					No. Rekening <span>{gift.accountNumber}</span><br />
					a.n. <strong>{gift.accountName}</strong>
					<button type="button" onclick={() => copyAccount(index, gift.accountNumber)}>
						Salin rekening
						<svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5">
							<rect x="6" y="2" width="8" height="10" rx="1" /><path d="M4 5H2v9h8" />
						</svg>
					</button>
					<div role="status">{copied === index ? copyNotice : ''}</div>
				</div>
				<div class="divider" aria-hidden="true">♥</div>
			{/each}
		</div>
	</section>
{/if}

{#if invitation.rsvp.enabled}
	<section class="rsvp" aria-label="RSVP">
		{@render backdrop(closing)}
		<h2 data-reveal>RSVP</h2>
		<p>Bantu kami mempersiapkan jamuan yang hangat dengan mengonfirmasi kehadiran Anda.</p>
		<div class="fields" data-reveal>
			<label>Nama<input type="text" placeholder="Nama" maxlength="80" autocomplete="off" /></label>
			<label>Konfirmasi kehadiran
				<select bind:value={attending}>
					<option value={true}>Hadir</option>
					<option value={false}>Tidak hadir</option>
				</select>
			</label>
			{#if attending}
				<label>Jumlah
					<select>
						{#each Array(Math.min(20, invitation.rsvp.maxAttendees ?? 1)).keys() as index (index)}
							<option>{index + 1} orang</option>
						{/each}
					</select>
				</label>
			{/if}
			<button type="button" onclick={() => rsvpNotice = demoNotice}>Coba RSVP</button>
			<p role="status">{rsvpNotice}</p>
		</div>
	</section>
{/if}

{#if invitation.wishes.enabled}
	<section class="wishes" aria-label="Ucapan dan doa">
		{@render backdrop(invitation.gallery[3] ?? closing)}
		<div class="glass" data-reveal>
			<h2><i>Ucapan</i> Doa</h2>
			<img class="wayang" src="/themes/art-sunda/wayang.png" alt="" width="110" height="145" loading="lazy" />
			<p>Berikan harapan dan doa tulus Anda untuk perjalanan baru kami.</p>
			<div class="fields">
				<label>Nama<input type="text" maxlength="80" autocomplete="off" /></label>
				<label>Ucapan<textarea rows="3" maxlength="2000"></textarea></label>
				<button type="button" onclick={() => wishNotice = demoNotice}>Coba ucapan</button>
				<p role="status">{wishNotice}</p>
			</div>
			{#each invitation.wishes.approved as wish, index (index)}
				<blockquote><strong>{wish.displayName}</strong><p>{wish.body}</p></blockquote>
			{/each}
		</div>
	</section>
{/if}

<footer>
	{#if closing}
		<img data-reveal src={closing.src} alt={closing.alt} width={closing.width} height={closing.height} loading="lazy" />
	{/if}
	<div data-reveal>
		{#if invitation.closingText}<p>{invitation.closingText}</p>{/if}
		Terima Kasih
		<h2>{invitation.couple[0].displayName} &amp; {invitation.couple[1].displayName}</h2>
	</div>
</footer>

<style>
	section, footer {
		position: relative;
		isolation: isolate;
		text-align: center;
		overflow-wrap: anywhere;
		color: var(--ink);
		font-size: 14px;
		line-height: 1.5;
		background: var(--ink);
	}

	h2, h3, p { margin: 0 }
	p { white-space: pre-line }
	h2 { font-size: 36px; font-weight: 500; line-height: 1.1; margin-bottom: 25px }
	h2 i { display: inline-block; font: 40px var(--script); transform: translateY(-15px); margin-right: -28px }
	img { display: block; object-fit: cover }
	button, input, textarea, select { font: inherit; box-sizing: border-box }
	button { background: var(--ink); color: white; min-height: 44px; border: 0; cursor: pointer }
	:is(button, input, textarea, select):focus-visible { outline: 3px double #fff; box-shadow: 0 0 0 4px #211c15 }
	.gallery { background: white; padding: 55px 15px 30px }
	.grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px }
	.grid button { width: 100%; padding: 0; overflow: hidden; aspect-ratio: 2/3 }
	.grid img { width: 100%; height: 100% }
	.grid button:hover img { opacity: .7 }
	dialog { max-width: min(94vw, 600px); padding: 0; border: 0; background: var(--ink); color: white }
	dialog::backdrop { background: #160f0eeb }
	dialog img { width: 100%; height: min(73svh, 800px); object-fit: contain }
	.controls { display: flex; align-items: center; justify-content: center; gap: 8px }
	.controls button { font: 32px system-ui; width: 48px }

	.story { padding: 70px 10px; background: #7a6958 }
	.panorama {
		position: sticky;
		top: 0;
		z-index: -1;
		height: 100svh;
		margin: -70px -10px calc(70px - 100svh);
		background: linear-gradient(#23150640, #23150640), var(--land) center/cover;
	}
	.story h2 { font: 48px/1.1 var(--script); color: white; text-shadow: 0 1px 6px #2f271f }
	ol { margin: 0 0 0 39px; list-style: none; border-left: 3px solid white; padding: 0 0 0 48px }
	li { position: relative; text-align: left }
	li + li { margin-top: 50px }
	li::before { content: '♥'; position: absolute; left: -65px; top: 4px; font-size: 16px; text-align: center; line-height: 32px; width: 32px; background: white; border-radius: 50% }
	article { position: relative; background: #fffffff0; padding: 20px 20px 30px }
	article::before { position: absolute; content: ''; top: 10px; right: 100%; border: 12px solid transparent; border-right-color: #fffffff0 }
	article img { width: 100%; height: auto; aspect-ratio: 2/3; margin-bottom: 30px }
	article h3 { font-size: 18px; margin: 0 10px 5px }
	article p { margin: 0 10px; font-size: 13px }

	.backdrop { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; object-position: center 35% }
	.gifts { padding: 54px 15px 25px }
	.arch {
		border-radius: 50% / min(45vw, 210px);
		border: 10px solid transparent;
		box-shadow: inset 0 0 0 3px #492722;
		background: linear-gradient(#ffffffed, #ffffffba) padding-box, var(--land) center/cover border-box;
		padding: 62px 30px 80px;
	}
	.wayang { margin: 0 auto 24px; object-fit: contain }
	.arch p { font-size: 13px; font-style: italic; margin-bottom: 22px }
	.account { font: 13px/1.45 system-ui,sans-serif }
	.account span { user-select: all }
	.account button { display: flex; align-items: center; gap: 10px; margin: 18px auto 0; padding: 0 20px; border-radius: 24px }
	.divider { display: flex; gap: 16px; align-items: center; justify-content: center; margin: 20px auto; font-size: 21px }
	.divider::before, .divider::after { content: ''; height: 2px; width: 28%; background: currentColor }
	.rsvp, .wishes { color: white; text-shadow: 0 1px 3px #26150a }
	.rsvp::before, .wishes::before { position: absolute; inset: 0; content: ''; background: #1c131077; z-index: -1 }
	.rsvp { padding: 25px 11% 50px }
	.rsvp h2 { font-size: 32px; font-weight: 700 }
	.fields { display: grid; gap: 12px; text-align: left; margin-top: 30px }
	.fields button { border: 2px solid white; font-size: 16px }
	input, select, textarea { display: block; width: 100%; padding: 10px; margin-top: 5px; color: #261e1b; border: 1px solid #726c67; background: white; font-size: 16px }
	.wishes { padding: 30px 15px }
	.glass { padding: 32px 20px 20px; background: #37261840; backdrop-filter: blur(4px); border: 1px solid #ffffff66; border-radius: 16px }
	.glass .wayang { filter: brightness(1.8) saturate(.45) }
	blockquote { margin: 15px 0 0; text-align: left; padding: 14px; border-radius: 10px; background: #1c110c80 }
	footer { background: var(--paper) center/cover; padding: 150px 11% 205px; font-size: 13px }
	footer img { width: min(100%,250px); height: auto; aspect-ratio: 250/318; border: 2px solid var(--ink); border-radius: 50% 50% 0 0 / 39% 39% 0 0; margin: auto; box-shadow: 0 0 12px #331b1170 }
	footer p { margin: 15px auto }
	footer h2 { font-size: 24px; margin: 5px 0; text-transform: uppercase }
</style>
