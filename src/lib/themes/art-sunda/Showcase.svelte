<script lang="ts">
  import type { InvitationViewModel } from '$lib/domain/invitations';
  let { photos }: {photos: InvitationViewModel['gallery']} = $props();
  let paused = $state(false);
</script>

<div class="showcase" data-reveal="zoom">
  <div class={['row',{paused}]} aria-hidden="true">
    {#each photos.slice(0,3) as photo,i (i)}
      <img loading="lazy" src={photo.src} width={photo.width} height={photo.height} alt="" style:animation-delay={-i*4+'s'} />
    {/each}
  </div>
  <button type="button" aria-label={paused?'Putar sorotan foto':'Jeda sorotan foto'} onclick={()=>paused=!paused}>{paused?'▶':'Ⅱ'}</button>
</div>

<style>
  .showcase { position:relative; padding:46px 0; background:linear-gradient(#38281ebb,#28181066),var(--land) center/cover; overflow:hidden }
  .row { display:grid; place-items:center; perspective:700px }
  img { grid-area:1/1; width:39%; height:auto; aspect-ratio:3/4; object-fit:cover; box-shadow:0 8px 30px #1d110d80; animation: rotate 12s infinite linear }
  @keyframes rotate {
    0%,100% { transform:translate3d(0,0,0) rotateY(0) }
    33.333% { transform:translate3d(-108%,0,-150px) rotateY(40deg) }
    49%,51% { transform:translate3d(0,0,-360px); opacity:0 }
    66.666% { transform:translate3d(108%,0,-150px) rotateY(-40deg); opacity:1 }
  }
  .paused img, .row:hover img { animation-play-state:paused }
  button { position:absolute; bottom:0; right:0; width:44px; height:44px; color:white; border:0; background:#0009; cursor:pointer }
  @media(prefers-reduced-motion:reduce){ .showcase{display:none} }
</style>
