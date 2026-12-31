<script lang="ts">
  import type { InvitationViewModel } from '$lib/domain/invitations';

  let { couple, ornaments, compact = false }: {
    couple: InvitationViewModel['couple'];
    ornaments: boolean;
    compact?: boolean;
  } = $props();
</script>

<div class={['monogram', { ornaments, compact }]} aria-hidden="true">
  {#each couple as person, i (i)}
    <span>{Array.from(person.displayName.trim())[0]?.toUpperCase()}</span>
  {/each}
</div>

<style>
  .monogram {display:flex;justify-content:center;align-items:center;width:37cqw;aspect-ratio:1;margin:0 auto 4cqw;color:#79352d;font:400 17cqw/1 'Times New Roman',serif}
  .compact {width:27cqw;font-size:12.4cqw;margin-bottom:3cqw}
  .ornaments {background:url('/themes/anselma/monogram.svg') center/contain no-repeat}
  span + span {margin-left:-.176em}
</style>
