<script>
	import { onMount, onDestroy } from 'svelte';
	import { createEventDispatcher } from 'svelte';
	import maplibregl from 'maplibre-gl';
	import { 
		generateTestRoute, 
		generateMultipleRoutes, 
		loadImage,
		interpolatePosition,
		calculateBearing,
		calculateDistance,
		findPointAtDistance
	} from './animationUtils.js';

	export let map;
	export let isPlaying = false;
	export let speed = 1;
	export let markerCount = 1;
	export let center = [-74.006, 40.7128];

	const dispatch = createEventDispatcher();

	let animationId;
	let startTime;
	let routes = [];
	let markers = [];
	let totalDistance = 0;
	let isInitialized = false;

	onMount(async () => {
		if (map) {
			await initializeAnimation();
		}
	});

	onDestroy(() => {
		stopAnimation();
		cleanup();
	});

	async function initializeAnimation() {
		if (!map || isInitialized) return;

		console.log('HTMLMarkerAnimation: Initializing with map:', map);
		console.log('HTMLMarkerAnimation: markerCount:', markerCount);

		try {
			// Generar rutas
			routes = generateMultipleRoutes(center, markerCount);
			
			// Calcular distancia total de la primera ruta como referencia
			const firstRoute = routes[0];
			totalDistance = 0;
			for (let i = 0; i < firstRoute.geometry.coordinates.length - 1; i++) {
				totalDistance += calculateDistance(
					firstRoute.geometry.coordinates[i],
					firstRoute.geometry.coordinates[i + 1]
				);
			}

			// Crear marcadores HTML
			markers = routes.map((route, index) => {
				const startPoint = route.geometry.coordinates[0];
				
				// Crear elemento HTML para el marcador
				const markerElement = document.createElement('div');
				markerElement.className = 'html-marker';
				markerElement.innerHTML = `
					<div class="marker-icon">
						<svg width="24" height="24" viewBox="0 0 24 24" fill="#007cba">
							<path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
						</svg>
					</div>
				`;

				// Crear marcador de MapLibre
				const marker = new maplibregl.Marker({
					element: markerElement,
					anchor: 'center'
				})
				.setLngLat(startPoint)
				.addTo(map);

				return {
					marker,
					element: markerElement,
					routeIndex: index,
					rotation: 0
				};
			});

			// Agregar rutas como líneas
			routes.forEach((route, index) => {
				map.addSource(`route-${index}`, {
					type: 'geojson',
					data: route
				});

				map.addLayer({
					id: `route-line-${index}`,
					type: 'line',
					source: `route-${index}`,
					layout: {
						'line-join': 'round',
						'line-cap': 'round'
					},
					paint: {
						'line-color': '#007cba',
						'line-width': 2,
						'line-opacity': 0.6
					}
				});
			});

			isInitialized = true;
			dispatch('initialized');

		} catch (error) {
			console.error('Error initializing HTML Marker animation:', error);
		}
	}

	function startAnimation() {
		console.log('HTMLMarkerAnimation: startAnimation called');
		console.log('HTMLMarkerAnimation: isInitialized:', isInitialized);
		console.log('HTMLMarkerAnimation: animationId:', animationId);
		
		if (!isInitialized || animationId) return; // Prevent multiple animation loops
		
		console.log('HTMLMarkerAnimation: Starting animation');
		startTime = performance.now();
		animate();
	}

	function stopAnimation() {
		if (animationId) {
			cancelAnimationFrame(animationId);
			animationId = null;
		}
	}

	function animate() {
		if (!isPlaying) {
			console.log('HTMLMarkerAnimation: Animation stopped - isPlaying is false');
			if (animationId) { // If animation was running, cancel it
				cancelAnimationFrame(animationId);
				animationId = null;
			}
			return;
		}

		const now = performance.now();
		const elapsed = (now - startTime) * speed / 1000; // segundos
		
		console.log('HTMLMarkerAnimation: Animating - elapsed:', elapsed);
		
		// Calcular nueva posición basada en el tiempo
		const animationDuration = 30; // 30 segundos para completar la ruta
		const progress = (elapsed % animationDuration) / animationDuration;
		
		// Actualizar marcadores
		markers.forEach((markerData, index) => {
			const route = routes[index];
			const routeDistance = progress * totalDistance;
			const pointInfo = findPointAtDistance(route.geometry.coordinates, routeDistance);
			
			// Calcular rotación basada en la dirección del movimiento
			const currentIndex = Math.floor(pointInfo.progress * (route.geometry.coordinates.length - 1));
			const nextIndex = Math.min(currentIndex + 1, route.geometry.coordinates.length - 1);
			const bearing = calculateBearing(
				route.geometry.coordinates[currentIndex],
				route.geometry.coordinates[nextIndex]
			);

			// Actualizar posición del marcador
			markerData.marker.setLngLat(pointInfo.point);
			
			// Actualizar rotación del elemento
			markerData.element.style.transform = `rotate(${bearing}deg)`;
			markerData.rotation = bearing;
		});

		animationId = requestAnimationFrame(animate);
	}

	function cleanup() {
		if (!map) return;

		// Remover marcadores HTML
		markers.forEach(markerData => {
			markerData.marker.remove();
		});
		markers = [];

		// Remover capas de rutas
		routes.forEach((_, index) => {
			if (map.getLayer(`route-line-${index}`)) {
				map.removeLayer(`route-line-${index}`);
			}
			if (map.getSource(`route-${index}`)) {
				map.removeSource(`route-${index}`);
			}
		});

		isInitialized = false;
	}

	// React to prop changes
	$: {
		if (isPlaying && isInitialized) {
			if (!animationId) { // Only start if not already running
				console.log('HTMLMarkerAnimation: isPlaying is true, initialized. Starting animation.');
				startTime = performance.now();
				animate();
			}
		} else {
			if (animationId) { // Only stop if running
				console.log('HTMLMarkerAnimation: isPlaying is false or not initialized. Stopping animation.');
				stopAnimation();
			}
		}
	}

	$: if (markerCount !== markers.length && isInitialized) {
		console.log('HTMLMarkerAnimation: Marker count changed, reinitializing');
		cleanup();
		initializeAnimation();
	}

	// React to map changes
	$: if (map && !isInitialized) {
		console.log('HTMLMarkerAnimation: Map changed, initializing');
		initializeAnimation();
	}

	export function reset() {
		stopAnimation();
		startTime = performance.now();
	}
</script>

<style>
	:global(.html-marker) {
		background: transparent;
		border: none;
		cursor: pointer;
	}

	:global(.marker-icon) {
		width: 24px;
		height: 24px;
		transition: transform 0.1s ease;
	}

	:global(.marker-icon svg) {
		width: 100%;
		height: 100%;
		filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
	}
</style>
