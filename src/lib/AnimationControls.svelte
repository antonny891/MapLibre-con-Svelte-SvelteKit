<script>
	import { createEventDispatcher } from 'svelte';

	const dispatch = createEventDispatcher();

	export let isPlaying = false;
	export let speed = 1;
	export let selectedMethod = 'symbol';
	export let markerCount = 1;

	const methods = [
		{ value: 'symbol', label: 'SymbolLayer + addImage' },
		{ value: 'html', label: 'HTML Marker' },
		{ value: 'canvas', label: 'Canvas Layer' }
	];

	const speeds = [
		{ value: 0.5, label: '0.5x' },
		{ value: 1, label: '1x' },
		{ value: 2, label: '2x' },
		{ value: 4, label: '4x' }
	];

	function handlePlayPause() {
		dispatch('playPause');
	}

	function handleReset() {
		dispatch('reset');
	}

	function handleSpeedChange(event) {
		speed = parseFloat(event.target.value);
		dispatch('speedChange', { speed });
	}

	function handleMethodChange(event) {
		selectedMethod = event.target.value;
		dispatch('methodChange', { method: selectedMethod });
	}

	function handleMarkerCountChange(event) {
		markerCount = parseInt(event.target.value);
		dispatch('markerCountChange', { count: markerCount });
	}
</script>

<div class="controls">
	<div class="control-group">
		<label for="method-select">Método de Animación:</label>
		<select id="method-select" bind:value={selectedMethod} on:change={handleMethodChange}>
			{#each methods as method}
				<option value={method.value}>{method.label}</option>
			{/each}
		</select>
	</div>

	<div class="control-group">
		<label for="marker-count">Número de Marcadores:</label>
		<input 
			id="marker-count"
			type="number" 
			min="1" 
			max="1000" 
			bind:value={markerCount} 
			on:input={handleMarkerCountChange}
		/>
	</div>

	<div class="control-group">
		<label for="speed-select">Velocidad:</label>
		<select id="speed-select" bind:value={speed} on:change={handleSpeedChange}>
			{#each speeds as speedOption}
				<option value={speedOption.value}>{speedOption.label}</option>
			{/each}
		</select>
	</div>

	<div class="control-group">
		<button on:click={handlePlayPause} class:disabled={!isPlaying && markerCount > 100}>
			{isPlaying ? 'Pausar' : 'Reproducir'}
		</button>
		<button on:click={handleReset}>Reset</button>
	</div>
</div>
