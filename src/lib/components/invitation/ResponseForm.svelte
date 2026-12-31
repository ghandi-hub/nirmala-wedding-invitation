<script lang="ts">

  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { InvitationViewModel } from '$lib/domain/invitations';

  let { invitation, kind, interactive }: {
    invitation: InvitationViewModel;
    kind: 'rsvp' | 'wish';
    interactive: boolean;
  } = $props();

  let attending = $state('yes');
  let busy = $state(false);
  let message = $state('');
  let requestId = '';
  const rsvp = $derived(kind === 'rsvp');
  const limit = $derived(invitation.rsvp.maxAttendees);
  const demo = 'Ini hanya pratinjau. Data tidak disimpan atau dikirim.';
  const send: SubmitFunction = ({formData, cancel}) => {
    if (!interactive || busy) { cancel(); return; }
    if (rsvp) {
      requestId ||= crypto.randomUUID();
      formData.set('requestId',requestId);
    }
    message = '';
    busy = true;
    return ({result,formElement}) => {
      busy = false;
      if ((result.type === 'success' || result.type === 'failure') && typeof result.data?.message === 'string') {
        message = result.data.message;
        if (result.type === 'success') {
          requestId = '';
          if (!rsvp) formElement.reset();
        }
      } else {
        message = 'Hasil pengiriman belum diketahui. Periksa koneksi dan coba lagi.';
      }
    };
  };
</script>

{#if interactive && rsvp && !limit}
  <p class="note">Gunakan tautan pribadi dari pengirim undangan untuk mengonfirmasi kehadiran.</p>
{:else}
  <form method="POST" action={rsvp ? '?/rsvp' : '?/wish'} {@attach (node) => enhance(node, send).destroy}
    oninput={() => { message = ''; requestId = ''; }} aria-busy={busy}>
    <fieldset disabled={busy}>
      {#if interactive && rsvp}
        <input type="hidden" name="formBinding" value={invitation.rsvp.formBinding} />
        <p>Atas nama <strong>{invitation.guestDisplayName}</strong></p>
      {:else}
        <label>Nama<input name="displayName" required maxlength="80" autocomplete="off" placeholder="Nama" /></label>
      {/if}
      {#if rsvp}
        <label>Konfirmasi kehadiran
          <select name="attending" bind:value={attending}>
            <option value="yes">Hadir</option>
            <option value="no">Tidak hadir</option>
          </select>
        </label>
        {#if attending === 'yes'}
          {#if invitation.editorDetails?.allowGuestCount === false}
            <input type="hidden" name="count" value="1" />
          {:else}
            <label>Jumlah tamu (maksimal {limit ?? 1})
              <input name="count" type="number" min="1" max={limit ?? 1} value="1" required />
            </label>
          {/if}
        {/if}
      {:else}
        <label>Ucapan<textarea name="body" required rows="3" maxlength="2000"></textarea></label>
      {/if}
      {#if interactive}
        <button type="submit">{busy ? 'Mengirim…' : rsvp ? 'Konfirmasi kehadiran' : 'Kirim ucapan'}</button>
      {:else}
        <button type="button" onclick={() => message = demo}>{rsvp ? 'Coba RSVP' : 'Coba ucapan'}</button>
      {/if}
    </fieldset>
    <p role="status">{message}</p>
  </form>
{/if}

<style>
  fieldset { min-width:0; border:0; padding:0; margin:26px 0 0; display:grid; gap:12px; text-align:left }
  label,p { font-size:15px }
  p { margin:0 }
  .note, p[role]:not(:empty) { background:var(--note-bg, #291b14bd); padding:13px; margin-top:14px; border-radius:8px }
  input,select,textarea,button { display:block; width:100%; padding:11px; margin-top:5px; font:16px/1.4 system-ui,sans-serif; background:var(--field-bg, white); color:var(--field-text, #261e1b); border:1px solid var(--field-border, #726c67) }
  button { cursor:pointer; border:2px solid white; background:var(--surface-ink, var(--ink)); color:white }
  button:disabled { opacity:.75; cursor:wait }
</style>
