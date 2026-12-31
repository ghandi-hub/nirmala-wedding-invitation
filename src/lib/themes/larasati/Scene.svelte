<script lang="ts">
  import scenes from './scenes.json';
  let { scene, ornaments }: { scene: keyof typeof scenes; ornaments: boolean } = $props();
  let width = $derived(scene === 'wide' ? 878 : scene === 'wideHero' ? 562 : 390);
  let art = $derived(scenes[scene]);
</script>

<div class="scene" aria-hidden="true" data-reveal>
  {#each art.layers as layer, i (i)}
    {#if ornaments || layer.file.startsWith('bg')}
      <div class={['layer', layer.enter, { flip: layer.flip, front: layer.file === 'orn-33' }]}
        style:left={layer.x / width * 100 + '%'} style:top={layer.y / art.height * 100 + '%'}
        style:width={layer.w / width * 100 + '%'} style:height={layer.h / art.height * 100 + '%'}
        style:opacity={layer.opacity} style:--delay={layer.delay+'ms'} style:--duration={layer.duration+'ms'}>
        <img alt="" src={'/themes/larasati/'+layer.file+'-min.png'} class={layer.motion}
          style:--speed={layer.speed} loading={scene==='opening' || scene==='hero' || scene.startsWith('wide') ? 'eager' : 'lazy'} />
      </div>
    {/if}
  {/each}
</div>

<style>
  .scene,.layer {position:absolute;inset:0;pointer-events:none}
  .layer {inset:auto}
  .flip {scale:-1 1}
  .front {z-index:2}
  img {width:100%;height:100%;display:block;max-width:none}
  @media(prefers-reduced-motion:no-preference){
    .visible .layer {animation:enter var(--duration) ease var(--delay) backwards}
    .fade-down {--start:translateY(-100px)}
    .fade-up-left {--start:translate(60px,60px)}
    .zoom-in {--start:scale(.6)}
    .zoom-out {--start:scale(1.2)}
    .visible img:is(.goyang,.goyang-slow) {transform-origin:center bottom;animation:sway var(--speed) ease-in-out infinite alternate}
    .goyang-slow {--angle:1deg}
    .goyang {--angle:3deg}
    .visible .cloud {animation:drift var(--speed) linear infinite}
    .visible .scaleAnimate {animation:zoom var(--speed) ease-in-out infinite alternate}
  }
  @keyframes enter {from {opacity:0;transform:var(--start,translateY(100px))}}
  @keyframes sway {from {transform:rotate(calc(-1 * var(--angle)))} to {transform:rotate(var(--angle))}}
  @keyframes drift {from {transform:translateX(-100%);opacity:0} 5%,90% {opacity:1} to {transform:translateX(0);opacity:0}}
  @keyframes zoom {50% {transform:scale(1.5)}}
</style>
