<script>
	import { onMount, onDestroy } from 'svelte';
	import { createEventDispatcher } from 'svelte';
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
	let canvas;
	let ctx;
	let markerImage;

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

		console.log('CanvasLayerAnimation: Initializing with map:', map);
		console.log('CanvasLayerAnimation: markerCount:', markerCount);

		try {
			// Cargar imagen del marcador
			markerImage = await loadImage('/assets/car.svg');
			console.log('CanvasLayerAnimation: Image loaded:', markerImage);

			// Crear canvas
			canvas = document.createElement('canvas');
			ctx = canvas.getContext('2d');
			
			// Configurar canvas
			canvas.width = 1024;
			canvas.height = 1024;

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

			// Crear marcadores
			markers = routes.map((route, index) => {
				const startPoint = route.geometry.coordinates[0];
				return {
					routeIndex: index,
					position: startPoint,
					rotation: 0,
					progress: 0
				};
			});

			// Agregar fuente de canvas
			map.addSource('canvas-source', {
				type: 'canvas',
				canvas: canvas,
				coordinates: [
					[-180, 85],
					[180, 85],
					[180, -85],
					[-180, -85]
				]
			});

			// Agregar capa de canvas
			map.addLayer({
				id: 'canvas-layer',
				type: 'raster',
				source: 'canvas-source',
				paint: {
					'raster-opacity': 1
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

			// Configurar animación del canvas
			map.on('render', updateCanvas);

			isInitialized = true;
			dispatch('initialized');

		} catch (error) {
			console.error('Error initializing Canvas Layer animation:', error);
		}
	}

	function updateCanvas() {
		if (!ctx || !markerImage) return;

		// Limpiar canvas
		ctx.clearRect(0, 0, canvas.width, canvas.height);

		// Dibujar marcadores
		markers.forEach((marker, index) => {
			const pixel = map.project(marker.position);
			
			// Convertir coordenadas del mapa a coordenadas del canvas
			const canvasX = (pixel.x / map.getCanvas().width) * canvas.width;
			const canvasY = (pixel.y / map.getCanvas().height) * canvas.height;

			// Solo dibujar si está en el viewport
			if (canvasX >= 0 && canvasX <= canvas.width && 
				canvasY >= 0 && canvasY <= canvas.height) {
				
				ctx.save();
				ctx.translate(canvasX, canvasY);
				ctx.rotate((marker.rotation * Math.PI) / 180);
				ctx.drawImage(markerImage, -16, -16, 32, 32);
				ctx.restore();
			}
		});

		// Notificar que el canvas ha sido actualizado
		map.getSource('canvas-source').update();
	}

	function startAnimation() {
		console.log('CanvasLayerAnimation: startAnimation called');
		console.log('CanvasLayerAnimation: isInitialized:', isInitialized);
		console.log('CanvasLayerAnimation: animationId:', animationId);
		
		if (!isInitialized || animationId) return; // Prevent multiple animation loops
		
		console.log('CanvasLayerAnimation: Starting animation');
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
			console.log('CanvasLayerAnimation: Animation stopped - isPlaying is false');
			if (animationId) { // If animation was running, cancel it
				cancelAnimationFrame(animationId);
				animationId = null;
			}
			return;
		}

		const now = performance.now();
		const elapsed = (now - startTime) * speed / 1000; // segundos
		
		console.log('CanvasLayerAnimation: Animating - elapsed:', elapsed);
		
		// Calcular nueva posición basada en el tiempo
		const animationDuration = 30; // 30 segundos para completar la ruta
		const progress = (elapsed % animationDuration) / animationDuration;
		
		// Actualizar marcadores
		markers.forEach((marker, index) => {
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

			marker.position = pointInfo.point;
			marker.rotation = bearing;
			marker.progress = pointInfo.progress;
		});

		animationId = requestAnimationFrame(animate);
	}

	function cleanup() {
		if (!map) return;

		// Remover event listener
		map.off('render', updateCanvas);

		// Remover capa de canvas
		if (map.getLayer('canvas-layer')) {
			map.removeLayer('canvas-layer');
		}
		if (map.getSource('canvas-source')) {
			map.removeSource('canvas-source');
		}

		// Remover capas de rutas
		routes.forEach((_, index) => {
			if (map.getLayer(`route-line-${index}`)) {
				map.removeLayer(`route-line-${index}`);
			}
			if (map.getSource(`route-${index}`)) {
				map.removeSource(`route-${index}`);
			}
		});

		// Limpiar canvas
		if (canvas) {
			canvas = null;
			ctx = null;
		}

		isInitialized = false;
	}

	// React to prop changes
	$: {
		if (isPlaying && isInitialized) {
			if (!animationId) { // Only start if not already running
				console.log('CanvasLayerAnimation: isPlaying is true, initialized. Starting animation.');
				startTime = performance.now();
				animate();
			}
		} else {
			if (animationId) { // Only stop if running
				console.log('CanvasLayerAnimation: isPlaying is false or not initialized. Stopping animation.');
				stopAnimation();
			}
		}
	}

	$: if (markerCount !== markers.length && isInitialized) {
		console.log('CanvasLayerAnimation: Marker count changed, reinitializing');
		cleanup();
		initializeAnimation();
	}

	// React to map changes
	$: if (map && !isInitialized) {
		console.log('CanvasLayerAnimation: Map changed, initializing');
		initializeAnimation();
	}

	export function reset() {
		stopAnimation();
		startTime = performance.now();
	}
</script>
