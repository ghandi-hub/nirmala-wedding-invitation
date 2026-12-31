<script lang="ts">
  import './studio.css';
  import { setContext, tick, untrack } from 'svelte';
  import { deserialize } from '$app/forms';
  import { resolve } from '$app/paths';
  import { ArrowLeft, Save, Loader2, Check, Eye, PanelLeft, ChevronLeft, ChevronRight, Smartphone, Tablet, Monitor, X } from '@lucide/svelte';
  import type { InvitationContent, InvitationMusic, InvitationStatus } from '$lib/domain/studio-content';
  import type { StudioState } from '$lib/domain/studio-state';
  import type { StudioUploads } from './context';
  import CoupleEditor from './sections/CoupleEditor.svelte';
  import HeroEditor from './sections/HeroEditor.svelte';
  import OpeningEditor from './sections/OpeningEditor.svelte';
  import StoryEditor from './sections/StoryEditor.svelte';
  import EventsEditor from './sections/EventsEditor.svelte';
  import CountdownEditor from './sections/CountdownEditor.svelte';
  import GalleryEditor from './sections/GalleryEditor.svelte';
  import RSVPEditor from './sections/RSVPEditor.svelte';
  import GuestbookEditor from './sections/GuestbookEditor.svelte';
  import GiftEditor from './sections/GiftEditor.svelte';
  import MusicEditor from './sections/MusicEditor.svelte';
  import ThemeEditor from './sections/ThemeEditor.svelte';
  import PublishEditor from './sections/PublishEditor.svelte';
  import WhatsAppShare from './WhatsAppShare.svelte';

  let { initial, invitationId, previewRevision, initialStatus, initialRevision, initialTracks }: {
    initial: StudioState; invitationId: string; previewRevision: number; initialStatus: InvitationStatus;
    initialRevision: number; initialTracks: { id: string; name: string; url: string }[];
  } = $props();
  type Document = { slug: string; theme: string; content: InvitationContent; music?: InvitationMusic };
  let doc = $state<Document>(untrack(() => ({ ...structuredClone(initial), music: initial.music ?? undefined })));
  let tracks = $state(untrack(() => structuredClone(initialTracks)));
  let revision = $state(untrack(() => initialRevision));
  let status = $state<InvitationStatus>(untrack(() => initialStatus));
  let savedSlug = $state(untrack(() => initial.slug));
  let savedNames = $state(untrack(() => [initial.content.couple.partner1.name, initial.content.couple.partner2.name]));
  let uploads = $state(0);
  let saving = $state(false);
  let saved = $state(false);
  setContext<StudioUploads>('studio-uploads', {
    change: delta => uploads += delta,
    get busy() { return uploads > 0 || saving; },
    getRevision: () => revision,
    imageSaved: next => { revision = next; saved = false; }
  });
  let lastSaved = $state('');
  let isSaved = $derived(saved && JSON.stringify(doc) === lastSaved);
  let error = $state('');
  let frame = $state<HTMLIFrameElement>();
  let previewOpen = $state(false);
  let previewClose = $state<HTMLButtonElement>();
  let previewTrigger: HTMLElement | null = null;
  let viewport = $state<'mobile' | 'tablet' | 'desktop'>('mobile');
  const sections = [
    ['couple','Mempelai'], ['hero','Hero & Cover'], ['opening','Pembuka & Quote'], ['story','Cerita Cinta'],
    ['events','Rangkaian Acara'], ['countdown','Countdown'], ['gallery','Galeri Foto'], ['rsvp','Form RSVP'],
    ['guestbook','Buku Tamu'], ['gift','Hadiah Digital'], ['music','Musik Latar'], ['theme','Pilih Tema'], ['publish','Publikasi & URL']
  ] as const;
  const descriptions = [
    'Perkenalkan dua nama di balik hari bahagia ini.', 'Pilih foto dan kata pembuka yang menyambut tamu kalian.',
    'Sampaikan salam dan kutipan yang berarti untuk kalian.', 'Ceritakan perjalanan kecil menuju hari yang besar.',
    'Lengkapi waktu dan tempat agar tamu mudah merencanakan kehadiran.', 'Tentukan waktu untuk menghitung hari menuju perayaan.',
    'Kumpulkan momen yang ingin kalian bagikan.', 'Atur bagaimana tamu mengonfirmasi kehadiran.',
    'Sediakan ruang untuk doa dan ucapan dari orang terdekat.', 'Tambahkan informasi hadiah jika ingin menampilkannya.',
    'Pilih musik untuk menemani tamu membuka undangan.', 'Temukan tampilan yang paling sesuai dengan cerita kalian.',
    'Periksa tautan, lalu bagikan undangan kalian.'
  ];
  let index = $state(0);
  let pane = $state<HTMLElement>();
  let active = $derived(sections[index]![0]);
  let title = $derived([doc.content.couple.partner1.name, doc.content.couple.partner2.name].filter(Boolean).join(' & ') || 'Undangan baru');
  function select(i: number) { if (!uploads && !saving && i >= 0 && i < sections.length) { index = i; pane?.scrollTo({ top: 0 }); } }
  async function openPreview(event: MouseEvent) {
    previewTrigger = event.currentTarget as HTMLElement;
    previewOpen = true;
    await tick();
    previewClose?.focus();
  }
  async function closePreview() {
    if (!previewOpen) return;
    previewOpen = false;
    await tick();
    previewTrigger?.focus();
  }
  function sendPreview() {
    frame?.contentWindow?.postMessage({ type: 'studio-preview', state: JSON.parse(JSON.stringify(doc)) }, window.location.origin);
  }
  $effect(() => {
    const payload = JSON.stringify(doc);
    if (frame && payload) sendPreview();
  });
  async function request(action: string, body: FormData) {
    const response = await fetch('?/' + action, { method: 'POST', body, headers: { 'x-sveltekit-action': 'true' } });
    const result = deserialize(await response.text());
    if (result.type !== 'success') {
      const message = result.type === 'failure' ? result.data?.message : undefined;
      throw Error(typeof message === 'string' ? message : 'Permintaan gagal. Coba lagi.');
    }
    return result.data;
  }
  async function saveChanges() {
    if (saving || uploads) throw Error('Tunggu sampai proses sebelumnya selesai.');
    saving = true; saved = false; error = '';
    try {
      const body = new FormData(); body.set('state', JSON.stringify(doc)); body.set('revision', String(revision));
      const result = await request('save_studio', body);
      revision = Number(result?.revision ?? revision);
      savedSlug = doc.slug;
      savedNames = [doc.content.couple.partner1.name, doc.content.couple.partner2.name];
      lastSaved = JSON.stringify(doc);
      saved = true;
    } catch (e) { error = e instanceof Error ? e.message : 'Gagal menyimpan.'; throw e; }
    finally { saving = false; }
  }
  async function publishToggle() {
    const result = await request('publish_studio', new FormData());
    revision = Number(result?.revision ?? revision);
    status = status === 'published' ? 'draft' : 'published';
  }
  function saveClick() { void saveChanges().catch(() => {}); }
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') void closePreview(); }}
  onmessage={(e) => {
    if (e.origin === window.location.origin && e.source === frame?.contentWindow && e.data?.type === 'studio-close-preview') void closePreview();
  }} />

{#snippet saveButton()}
  <button type="button" class="studio-button studio-primary" disabled={saving || uploads > 0} onclick={saveClick}>
    {#if saving}<Loader2 size={16} class="animate-spin" />{:else if isSaved}<Check size={16} />{:else}<Save size={16} />{/if}
    <span>{saving ? 'Menyimpan...' : isSaved ? 'Tersimpan' : 'Simpan perubahan'}</span>
  </button>
{/snippet}

<div class="creator-studio">
  <header class="studio-topbar" inert={previewOpen}>
    <div class="studio-identity">
      <a href={resolve('/dashboard/invitations')} class="studio-back" aria-label="Kembali ke undangan"><ArrowLeft size={18} /></a>
      <div class="studio-title"><span class="studio-wordmark">
        <svg aria-hidden="true" viewBox="0 0 120 74" width="28" height="18" fill="none" stroke="currentColor" stroke-width="3">
          <path d="M60 69Q23 32 60 4Q97 32 60 69ZM60 69Q22 68 17 21Q55 22 60 69ZM60 69Q98 68 103 21Q65 22 60 69Z" />
        </svg>
        Kembang Undangan <span>/ Studio</span></span><h1 title={title}>{title}</h1></div>
    </div>
    <div class="studio-top-actions"><span class={['badge', 'studio-status', { online: status === 'published' }]}>{status === 'published' ? 'Online' : 'Draft'}</span>
      <div class="desktop-save">{@render saveButton()}</div></div>
  </header>
  <div class="studio-workspace">
    <aside class="studio-sidebar" aria-label="Bagian undangan" inert={previewOpen}>
      <p class="studio-eyebrow">SUSUN UNDANGAN</p>
      <nav>
        {#each sections as section, i (section[0])}
          {#if i === 0 || i === 6 || i === 11}<p class="nav-group">{i === 0 ? 'Cerita & acara' : i === 6 ? 'Foto & interaksi' : 'Tampilan & publikasi'}</p>{/if}
          <button type="button" class={{ active: index === i }} disabled={saving || uploads > 0} aria-current={index === i ? 'step' : undefined} onclick={() => select(i)}>
            <span class="nav-number">{String(i + 1).padStart(2, '0')}</span><span>{section[1]}</span>
          </button>
        {/each}
      </nav>
      <p class="sidebar-note">Dibuat sedikit demi sedikit.<br />Jangan lupa simpan perubahan.</p>
    </aside>
    <main class="studio-editor" bind:this={pane} inert={previewOpen}>
      <div class="mobile-section-picker">
        <label for="studio-section"><PanelLeft size={15} /> Bagian undangan <span>{index + 1} / {sections.length}</span></label>
        <select id="studio-section" value={index} disabled={saving || uploads > 0} onchange={(e) => select(Number(e.currentTarget.value))}>
          {#each sections as section, i (section[0])}<option value={i}>{i + 1}. {section[1]}</option>{/each}
        </select>
      </div>
      <div class="studio-editor-content">
        <header class="editor-heading"><p class="studio-eyebrow">BAGIAN {String(index + 1).padStart(2, '0')} <span>/ {sections.length}</span></p>
          <h2>{sections[index]![1]}</h2><p>{descriptions[index]}</p></header>
        {#if error}<p class="studio-error" role="alert">{error}</p>{/if}
        <fieldset disabled={saving || uploads > 0} class="editor-fields" aria-label={sections[index]![1]}>
          {#if active === 'couple'}<CoupleEditor bind:couple={doc.content.couple} />
          {:else if active === 'hero'}<HeroEditor bind:hero={doc.content.hero} />
          {:else if active === 'opening'}<OpeningEditor bind:opening={doc.content.opening} />
          {:else if active === 'story'}<StoryEditor bind:stories={doc.content.stories} />
          {:else if active === 'events'}<EventsEditor bind:events={doc.content.events} />
          {:else if active === 'countdown'}<CountdownEditor bind:countdown={doc.content.countdown} />
          {:else if active === 'gallery'}<GalleryEditor bind:gallery={doc.content.gallery} />
          {:else if active === 'rsvp'}<RSVPEditor bind:rsvp={doc.content.rsvp} />
          {:else if active === 'guestbook'}<GuestbookEditor bind:guestbook={doc.content.guestbook} />
          {:else if active === 'gift'}<GiftEditor bind:gift={doc.content.gift} />
          {:else if active === 'music'}<MusicEditor bind:music={doc.music} bind:tracks />
          {:else if active === 'theme'}<ThemeEditor bind:theme={doc.theme} content={doc.content} />
          {:else}
            <PublishEditor {invitationId} bind:slug={doc.slug} bind:status onSave={saveChanges} onPublishToggle={publishToggle} />
            {#if status === 'published'}
              <div class="mt-6"><WhatsAppShare slug={savedSlug} coupleName={savedNames.filter(Boolean).join(' & ')}
                coupleFullName={[doc.content.couple.partner1.fullName, doc.content.couple.partner2.fullName].filter(Boolean).join(' & ')} /></div>
            {/if}
          {/if}
        </fieldset>
        <div class="studio-step-nav">
          <button type="button" class="studio-button" disabled={index === 0} onclick={() => select(index - 1)}><ChevronLeft size={16} /> Sebelumnya</button>
          <span>{index + 1} / {sections.length}</span>
          {#if index < sections.length - 1}<button type="button" class="studio-button studio-next" onclick={() => select(index + 1)}>Selanjutnya <ChevronRight size={16} /></button>
          {:else}<button type="button" class="studio-button studio-next" onclick={openPreview}><Eye size={16} /> Pratinjau</button>{/if}
        </div>
      </div>
    </main>
    <aside class={['studio-preview', { 'preview-open': previewOpen }]} aria-label="Pratinjau undangan"
      role={previewOpen ? 'dialog' : undefined} aria-modal={previewOpen ? 'true' : undefined}>
      <div class="preview-toolbar"><div><span class="studio-eyebrow">PRATINJAU</span><p>Art Sunda</p></div>
        <div class="preview-sizes" aria-label="Ukuran pratinjau">
          {#each [{id:'mobile', icon:Smartphone, label:'Ponsel'}, {id:'tablet', icon:Tablet, label:'Tablet'}, {id:'desktop', icon:Monitor, label:'Desktop'}] as mode (mode.id)}
            <button type="button" aria-label={mode.label} aria-pressed={viewport === mode.id} class={{ active: viewport === mode.id }}
              onclick={() => viewport = mode.id as typeof viewport}><mode.icon size={17} /></button>
          {/each}
        </div>
        <button type="button" class="preview-close studio-button" bind:this={previewClose} onclick={closePreview}><X size={18} /> Kembali edit</button>
      </div>
      <div class="preview-canvas"><div class={['preview-frame', { phone: viewport === 'mobile', tablet: viewport === 'tablet' }]}>
        <iframe bind:this={frame} title="Pratinjau Art Sunda"
          src={'/preview/' + invitationId + '?studio=1&revision=' + previewRevision + (previewOpen ? '&view=full' : '&view=inline')}
          onload={sendPreview}></iframe>
      </div></div>
      <p class="preview-footnote">Pratinjau langsung · Perubahan tersimpan setelah klik Simpan</p>
    </aside>
  </div>
  <footer class="studio-mobile-actions" inert={previewOpen}>
    <button type="button" class="studio-button" onclick={openPreview}><Eye size={17} /> Pratinjau</button>
    {@render saveButton()}
  </footer>
</div>

<style>
  @layer base {
    :global(:where(.creator-studio) :is(h1, h2, h3, p, fieldset)) { margin: 0; }
  }
  :global(:where(.creator-studio) button) { font-family: inherit; }
  :global(.creator-studio .studio-back) { color: #242820; }
  .studio-preview :global(.preview-frame) { height: 100%; }
  .preview-frame iframe { display:block; width:100%; height:100%; min-height:500px; border:0; }
</style>
