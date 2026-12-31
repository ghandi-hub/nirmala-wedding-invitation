<script lang="ts">
  import MediaUpload from './MediaUpload.svelte';
  let { position, partner, photo }: {
    position: number;
    partner?: { id: string; displayName: string; fullName: string | null; profile: string | null; familyText: string | null };
    photo?: { id: string; src: string };
  } = $props();
</script>

<section class="border border-base-300 rounded-box p-4 grid gap-4">
  <h3 class="font-semibold">Mempelai {position}</h3>
  <form method="POST" action="?/add_partner" class="grid gap-3">
    <input type="hidden" name="position" value={position} />
    <label class="form-control"><span class="label-text py-1">Nama panggilan</span>
      <input name="displayName" value={partner?.displayName ?? ''} required maxlength="80" class="input input-bordered w-full" />
    </label>
    <label class="form-control"><span class="label-text py-1">Nama lengkap</span>
      <input name="fullName" value={partner?.fullName ?? ''} maxlength="160" class="input input-bordered w-full" />
    </label>
    <label class="form-control"><span class="label-text py-1">Putra / putri dari</span>
      <input name="familyText" value={partner?.familyText ?? ''} maxlength="500" class="input input-bordered w-full" />
    </label>
    <label class="form-control"><span class="label-text py-1">Profil (opsional)</span>
      <textarea name="profile" value={partner?.profile ?? ''} maxlength="2000" class="textarea textarea-bordered w-full"></textarea>
    </label>
    <div><button class="btn btn-primary btn-sm" type="submit">Simpan mempelai</button></div>
  </form>
  {#if partner}
    <MediaUpload role="profile" targetId={partner.id} {position} label="Foto mempelai" existing={photo} />
  {/if}
</section>
