<script lang="ts">
	let { src }: { src: string } = $props();
	let player = $state<HTMLAudioElement>();
	let playing = $state(false);
	let message = $state('');

	$effect(() => {
		const current = player;
		playing = false;
		message = '';
		return () => current?.pause();
	});

	// Call directly from a user gesture so the browser can allow playback.
	export async function play() {
		const current = player;
		if (!current) return;
		message = '';
		try {
			await current.play();
		} catch (error) {
			if (current !== player || (error instanceof Error && error.name === 'AbortError')) return;
			message = 'Musik belum dapat diputar. Silakan coba lagi.';
		}
	}

	export function pause() {
		player?.pause();
	}
</script>

{#key src}
	<audio
		bind:this={player}
		{src}
		preload="none"
		loop
		onplaying={() => { playing = true; message = ''; }}
		onpause={() => (playing = false)}
		onerror={() => { playing = false; message = 'Musik tidak tersedia.'; }}
	></audio>
{/key}
<div class="music">
	<span role="status">{message}</span>
	<button
		type="button" data-playing={playing}
		aria-label={playing ? 'Jeda musik' : 'Putar musik'}
		onclick={() => playing ? pause() : play()}
	>
		<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
			<path d={playing ? 'M6 4h4v16H6zm8 0h4v16h-4z' : 'M7 4v16l13-8z'} />
		</svg>
	</button>
</div>

<style>
	.music {
		position: fixed;
		right: max(12px, calc(50% - 213px));
		bottom: calc(16px + env(safe-area-inset-bottom));
		z-index: 20;
		display: flex;
		align-items: center;
		gap: 8px;
		max-width: calc(100vw - 24px);
	}
	button, span:not(:empty) {
		background: var(--ink, #564438);
		color: white;
		border: 1px solid white;
	}
	button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		flex: none;
		cursor: pointer;
	}
	span:not(:empty) {
		padding: 8px;
		max-width: 15rem;
		border-radius: 6px;
		font: 0.875rem/1.4 system-ui, sans-serif;
	}
  @media(prefers-reduced-motion:no-preference) { button[data-playing="true"] svg { animation: spin 4s linear infinite } }
  @keyframes spin { to { transform: rotate(360deg) } }
</style>
