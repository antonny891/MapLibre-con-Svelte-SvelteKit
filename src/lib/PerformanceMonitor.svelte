<script>
	import { onMount, onDestroy } from 'svelte';

	export let fps = 0;
	export let frameTime = 0;
	export let markerCount = 0;
	export let method = '';

	let frameCount = 0;
	let lastTime = 0;
	let animationId;

	function updateFPS() {
		const now = performance.now();
		frameCount++;

		if (now - lastTime >= 1000) {
			fps = Math.round((frameCount * 1000) / (now - lastTime));
			frameTime = Math.round((now - lastTime) / frameCount);
			frameCount = 0;
			lastTime = now;
		}

		animationId = requestAnimationFrame(updateFPS);
	}

	onMount(() => {
		lastTime = performance.now();
		updateFPS();
	});

	onDestroy(() => {
		if (animationId) {
			cancelAnimationFrame(animationId);
		}
	});
</script>

<div class="performance-info">
	<div>FPS: {fps}</div>
	<div>Frame Time: {frameTime}ms</div>
	<div>Marcadores: {markerCount}</div>
	<div>Método: {method}</div>
</div>
