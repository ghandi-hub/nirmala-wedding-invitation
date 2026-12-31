<script lang="ts">
  import { onMount } from 'svelte';
  import { ContactRound } from '@lucide/svelte';
  let { onpick }: { onpick: (name: string, phone: string) => void } = $props();
  type Contact = { name?: string[]; tel?: string[] };
  type Picker = { getProperties: () => Promise<string[]>; select: (properties: string[], options: { multiple: boolean }) => Promise<Contact[]> };
  let picker: Picker | undefined;
  let properties: string[] = [];
  let supported = $state(false);
  let busy = $state(false);
  let feedback = $state('');
  let numbers = $state<string[]>([]);
  let selected = $state('');
  let name = '';
  onMount(() => {
    const candidate = (navigator as Navigator & { contacts?: Picker }).contacts;
    if (!window.isSecureContext || window.top !== window.self || !candidate?.select || !candidate.getProperties) return;
    void candidate.getProperties().then(props => {
      if (!props.includes('tel')) return;
      properties = props.includes('name') ? ['name', 'tel'] : ['tel'];
      picker = candidate; supported = true;
    }).catch(() => {});
  });
  async function pick() {
    if (!picker || busy) return;
    busy = true; feedback = ''; numbers = [];
    try {
      const contact = (await picker.select(properties, { multiple: false }))[0];
      if (!contact) return;
      name = contact.name?.find(n => n.trim())?.trim() ?? '';
      const phones = [...new Set((contact.tel ?? []).map(n => n.trim()).filter(Boolean))];
      if (!phones.length) { feedback = 'Kontak ini tidak memiliki nomor telepon.'; return; }
      if (phones.length === 1) { onpick(name, phones[0]!); feedback = 'Nomor kontak terisi.'; }
      else { numbers = phones; selected = ''; feedback = 'Pilih nomor yang ingin digunakan.'; }
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) feedback = 'Kontak tidak dapat dibuka. Isi nomor secara manual.';
    } finally { busy = false; }
  }
</script>

<div class="space-y-2">
  {#if supported}
    <button type="button" class="btn btn-outline btn-sm" disabled={busy} onclick={pick}>
      <ContactRound size={16} /> Pilih dari kontak
    </button>
  {:else}
    <p class="text-xs text-base-content/65">Pemilihan kontak tersedia di browser ponsel yang mendukungnya. Nomor bisa diisi manual.</p>
  {/if}
  {#if numbers.length}
    <label class="block text-sm">Nomor kontak
      <select class="select select-bordered w-full" bind:value={selected} onchange={(event) => {
        const value = event.currentTarget.value;
        if (value) { onpick(name, value); numbers = []; feedback = 'Nomor kontak terisi.'; }
      }}>
        <option value="">Pilih nomor</option>
        {#each numbers as number (number)}<option value={number}>{number}</option>{/each}
      </select>
    </label>
  {/if}
  {#if feedback}<p role="status" class="text-xs text-base-content/70">{feedback}</p>{/if}
</div>
