<script>
	import { onMount, onDestroy } from 'svelte';
	import { createEventDispatcher } from 'svelte';
	import { 
		generateTestRoute, 
		generateMultipleRoutes, 
		createMarker, 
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
	let currentDistance = 0;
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

		console.log('SymbolLayerAnimation: Initializing with map:', map);
		console.log('SymbolLayerAnimation: markerCount:', markerCount);

		try {
			// Cargar imagen del marcador solo si no existe
			if (!map.hasImage('car-marker')) {
				const markerImage = await loadImage('/assets/car.svg');
				console.log('SymbolLayerAnimation: Image loaded:', markerImage);
				map.addImage('car-marker', markerImage, { sdf: false });
			} else {
				console.log('SymbolLayerAnimation: Image car-marker already exists');
			}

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

			// Crear marcadores iniciales
			markers = routes.map((route, index) => {
				const startPoint = route.geometry.coordinates[0];
				return createMarker(startPoint, {
					routeIndex: index,
					icon: 'car-marker',
					rotation: 0
				});
			});

			// Agregar fuente de datos
			map.addSource('animated-markers', {
				type: 'geojson',
				data: {
					type: 'FeatureCollection',
					features: markers
				}
			});

			// Agregar capa de símbolos
			map.addLayer({
				id: 'markers-layer',
				type: 'symbol',
				source: 'animated-markers',
				layout: {
					'icon-image': ['get', 'icon'],
					'icon-size': 1,
					'icon-rotate': ['get', 'rotation'],
					'icon-rotation-alignment': 'map',
					'icon-allow-overlap': true,
					'icon-ignore-placement': true
				}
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
			console.error('Error initializing SymbolLayer animation:', error);
		}
	}

	function startAnimation() {
		console.log('SymbolLayerAnimation: startAnimation called');
		console.log('SymbolLayerAnimation: isInitialized:', isInitialized);
		console.log('SymbolLayerAnimation: animationId:', animationId);
		
		if (!isInitialized || animationId) return; // Prevent multiple animation loops
		
		console.log('SymbolLayerAnimation: Starting animation');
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
			console.log('SymbolLayerAnimation: Animation stopped - isPlaying is false');
			if (animationId) { // If animation was running, cancel it
				cancelAnimationFrame(animationId);
				animationId = null;
			}
			return;
		}

		const now = performance.now();
		const elapsed = (now - startTime) * speed / 1000; // segundos
		
		console.log('SymbolLayerAnimation: Animating - elapsed:', elapsed);
		
		// Calcular nueva posición basada en el tiempo
		const animationDuration = 30; // 30 segundos para completar la ruta
		const progress = (elapsed % animationDuration) / animationDuration;
		
		// Actualizar marcadores
		markers = markers.map((marker, index) => {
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

			return {
				...marker,
				geometry: {
					...marker.geometry,
					coordinates: pointInfo.point
				},
				properties: {
					...marker.properties,
					rotation: bearing
				}
			};
		});

		// Actualizar datos en el mapa
		map.getSource('animated-markers').setData({
			type: 'FeatureCollection',
			features: markers
		});

		animationId = requestAnimationFrame(animate);
	}

	function cleanup() {
		if (!map) return;

		// Remover capas
		routes.forEach((_, index) => {
			if (map.getLayer(`route-line-${index}`)) {
				map.removeLayer(`route-line-${index}`);
			}
			if (map.getSource(`route-${index}`)) {
				map.removeSource(`route-${index}`);
			}
		});

		if (map.getLayer('markers-layer')) {
			map.removeLayer('markers-layer');
		}
		if (map.getSource('animated-markers')) {
			map.removeSource('animated-markers');
		}
		if (map.hasImage('car-marker')) {
			map.removeImage('car-marker');
		}

		isInitialized = false;
	}

	// React to prop changes
	$: {
		if (isPlaying && isInitialized) {
			if (!animationId) { // Only start if not already running
				console.log('SymbolLayerAnimation: isPlaying is true, initialized. Starting animation.');
				startTime = performance.now();
				animate();
			}
		} else {
			if (animationId) { // Only stop if running
				console.log('SymbolLayerAnimation: isPlaying is false or not initialized. Stopping animation.');
				stopAnimation();
			}
		}
	}

	$: if (markerCount !== markers.length && isInitialized) {
		console.log('SymbolLayerAnimation: Marker count changed, reinitializing');
		cleanup();
		initializeAnimation();
	}

	// React to map changes
	$: if (map && !isInitialized) {
		console.log('SymbolLayerAnimation: Map changed, initializing');
		initializeAnimation();
	}

	export function reset() {
		stopAnimation();
		currentDistance = 0;
		startTime = performance.now();
	}
</script>
