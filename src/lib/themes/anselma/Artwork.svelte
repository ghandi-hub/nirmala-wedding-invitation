<script lang="ts">
  import layers from './cover-layout.json';
  import type { InvitationViewModel } from '$lib/domain/invitations';
  const isPortrait = (n: number) => n === 44 || n === 17;
  let { scene, photo, ornaments = true }: {
    scene: keyof typeof layers;
    photo?: InvitationViewModel['cover'];
    ornaments?: boolean;
  } = $props();
</script>

<div class="art" data-reveal>
  {#each layers[scene] as layer (layer.n)}
    {#if (isPortrait(layer.n) && photo) || (!isPortrait(layer.n) && (ornaments || layer.file.startsWith('bg-') || layer.file.startsWith('frame-')))}
      <div class={['piece', { mirrored: layer.mirror, faded: layer.n < 2 }]}
        style:left={layer.x + '%'} style:top={layer.y + '%'} style:width={layer.w + '%'} style:height={layer.h + '%'}
        style:--from={layer.from} style:--delay={layer.delay + 'ms'} style:--duration={layer.ms + 'ms'}
        style:--sway={layer.swing + 's'} style:--pivot={layer.origin}>
        <div class="enter">
          {#if isPortrait(layer.n) && photo}
            <img class={['photo', { partner: layer.n === 44 }]} src={photo.src} alt={photo.alt} />
          {/if}
          {#if layer.n !== 44}
            <img class={{sway: layer.swing > 0}} src={'/themes/anselma/source/' + layer.file} alt="" loading={scene === 'hero' ? 'eager' : 'lazy'} />
          {/if}
        </div>
      </div>
    {/if}
  {/each}
</div>

<style>
  .art,.piece,.enter,img {position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
  .mirrored {transform:scaleX(-1)}
  .faded {opacity:.5}
  .photo {object-fit:cover;object-position:center 25%;mask:url('/themes/anselma/source/mask-cover.png') center/100% 100% no-repeat}
  .photo.partner {mask-image:url('/themes/anselma/source/frame-couple.png')}
  @media(prefers-reduced-motion:no-preference) {
    .art:global(.visible) .enter {animation:appear var(--duration) ease var(--delay) backwards}
    .art:global(.visible) .sway {animation:sway var(--sway) ease-in-out infinite alternate;transform-origin:var(--pivot)}
  }
  @keyframes appear {from {opacity:0;transform:var(--from)}}
  @keyframes sway {from {transform:rotate(-3deg)} to {transform:rotate(3deg)}}
</style>
