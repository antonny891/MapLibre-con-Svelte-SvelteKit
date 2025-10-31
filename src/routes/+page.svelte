<script>
	import { onMount } from 'svelte';
	import MapLibreMap from '$lib/MapLibreMap.svelte';
	import AnimationControls from '$lib/AnimationControls.svelte';
	import PerformanceMonitor from '$lib/PerformanceMonitor.svelte';
	import SymbolLayerAnimation from '$lib/SymbolLayerAnimation.svelte';
	import HTMLMarkerAnimation from '$lib/HTMLMarkerAnimation.svelte';
	import CanvasLayerAnimation from '$lib/CanvasLayerAnimation.svelte';

	let map;
	let mapLoaded = false;
	let isPlaying = false;
	let speed = 1;
	let selectedMethod = 'symbol';
	let markerCount = 1;
	let fps = 0;
	let frameTime = 0;

	// Coordenadas de prueba (Nueva York)
	const testCenter = [-74.006, 40.7128];

	function handleMapLoaded(event) {
		console.log('Page: handleMapLoaded called with event:', event);
		map = event.detail.map;
		mapLoaded = true;
		console.log('Page: Map loaded:', map);
		console.log('Page: mapLoaded set to:', mapLoaded);
	}

	function handlePlayPause() {
		console.log('Page: handlePlayPause called');
		console.log('Page: isPlaying before:', isPlaying);
		isPlaying = !isPlaying;
		console.log('Page: isPlaying after:', isPlaying);
		console.log('Page: map:', map);
		console.log('Page: mapLoaded:', mapLoaded);
	}

	function handleReset() {
		isPlaying = false;
		// Reset será manejado por cada componente de animación
	}

	function handleSpeedChange(event) {
		speed = event.detail.speed;
	}

	function handleMethodChange(event) {
		selectedMethod = event.detail.method;
		isPlaying = false; // Pausar al cambiar método
	}

	function handleMarkerCountChange(event) {
		markerCount = event.detail.count;
		isPlaying = false; // Pausar al cambiar número de marcadores
	}

	function handleInitialized() {
		console.log(`${selectedMethod} animation initialized`);
	}
</script>

<svelte:head>
	<title>MapLibre Assets Animation Research</title>
	<meta name="description" content="Investigación sobre movimiento de assets en MapLibre con Svelte/SvelteKit" />
</svelte:head>

<main>
	<MapLibreMap 
		center={testCenter}
		zoom={12}
		on:mapLoaded={handleMapLoaded}
	/>

	<!-- Debug info -->
	<div style="position: absolute; top: 10px; left: 10px; background: white; padding: 10px; z-index: 1000; font-size: 12px;">
		<p>Map Loaded: {mapLoaded}</p>
		<p>Map: {map ? 'Yes' : 'No'}</p>
		<p>Method: {selectedMethod}</p>
		<p>Playing: {isPlaying}</p>
		<p>Speed: {speed}</p>
		<p>Markers: {markerCount}</p>
		<button on:click={() => console.log('Map object:', map)}>Log Map</button>
	</div>

	{#if mapLoaded}
		<AnimationControls
			bind:isPlaying
			bind:speed
			bind:selectedMethod
			bind:markerCount
			on:playPause={handlePlayPause}
			on:reset={handleReset}
			on:speedChange={handleSpeedChange}
			on:methodChange={handleMethodChange}
			on:markerCountChange={handleMarkerCountChange}
		/>

		<PerformanceMonitor
			bind:fps
			bind:frameTime
			{markerCount}
			method={selectedMethod}
		/>

		{#if selectedMethod === 'symbol'}
			<SymbolLayerAnimation
				{map}
				{isPlaying}
				{speed}
				{markerCount}
				center={testCenter}
				on:initialized={handleInitialized}
			/>
		{:else if selectedMethod === 'html'}
			<HTMLMarkerAnimation
				{map}
				{isPlaying}
				{speed}
				{markerCount}
				center={testCenter}
				on:initialized={handleInitialized}
			/>
		{:else if selectedMethod === 'canvas'}
			<CanvasLayerAnimation
				{map}
				{isPlaying}
				{speed}
				{markerCount}
				center={testCenter}
				on:initialized={handleInitialized}
			/>
		{/if}
	{/if}
</main>

<style>
	main {
		position: relative;
		width: 100vw;
		height: 100vh;
		overflow: hidden;
	}
</style>
