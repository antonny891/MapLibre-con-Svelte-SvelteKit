<script>
	import { onMount, onDestroy } from 'svelte';
	import maplibregl from 'maplibre-gl';
	import { createEventDispatcher } from 'svelte';

	export let center = [-74.006, 40.7128]; // NYC por defecto
	export let zoom = 10;
	export let style = 'https://demotiles.maplibre.org/style.json'; // OSM style
	export let width = '100%';
	export let height = '100%';

	const dispatch = createEventDispatcher();
	let mapContainer;
	let map;

	onMount(() => {
		console.log('MapLibreMap: onMount called');
		console.log('MapLibreMap: maplibregl:', maplibregl);
		console.log('MapLibreMap: mapContainer:', mapContainer);
		
		try {
			map = new maplibregl.Map({
				container: mapContainer,
				style: style,
				center: center,
				zoom: zoom
			});

			console.log('MapLibreMap: Map created:', map);

			map.on('load', () => {
				console.log('MapLibreMap: Map loaded event fired');
				dispatch('mapLoaded', { map });
			});
		} catch (error) {
			console.error('MapLibreMap: Error creating map:', error);
		}

		map.on('move', () => {
			dispatch('mapMove', { 
				center: map.getCenter(), 
				zoom: map.getZoom() 
			});
		});

		return () => {
			if (map) {
				map.remove();
			}
		};
	});

	onDestroy(() => {
		if (map) {
			map.remove();
		}
	});

	// Exponer métodos del mapa
	export function getMap() {
		return map;
	}

	export function addSource(id, source) {
		if (map) {
			map.addSource(id, source);
		}
	}

	export function addLayer(layer) {
		if (map) {
			map.addLayer(layer);
		}
	}

	export function removeLayer(id) {
		if (map) {
			map.removeLayer(id);
		}
	}

	export function removeSource(id) {
		if (map) {
			map.removeSource(id);
		}
	}

	export function addImage(name, image, options = {}) {
		if (map) {
			map.addImage(name, image, options);
		}
	}

	export function setData(sourceId, data) {
		if (map) {
			const source = map.getSource(sourceId);
			if (source) {
				source.setData(data);
			}
		}
	}

	export function flyTo(options) {
		if (map) {
			map.flyTo(options);
		}
	}

	export function setCenter(center) {
		if (map) {
			map.setCenter(center);
		}
	}

	export function setZoom(zoom) {
		if (map) {
			map.setZoom(zoom);
		}
	}
</script>

<div 
	bind:this={mapContainer} 
	style="width: {width}; height: {height};"
	class="map-container"
></div>

<style>
	.map-container {
		position: relative;
	}
</style>
