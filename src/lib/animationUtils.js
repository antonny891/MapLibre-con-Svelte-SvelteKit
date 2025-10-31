/**
 * Utilidades para animación de assets en MapLibre
 */

/**
 * Interpola entre dos puntos geográficos
 * @param {Array} start - [lng, lat]
 * @param {Array} end - [lng, lat]
 * @param {number} progress - 0 a 1
 * @returns {Array} [lng, lat]
 */
export function interpolatePosition(start, end, progress) {
	return [
		start[0] + (end[0] - start[0]) * progress,
		start[1] + (end[1] - start[1]) * progress
	];
}

/**
 * Calcula el bearing (dirección) entre dos puntos
 * @param {Array} start - [lng, lat]
 * @param {Array} end - [lng, lat]
 * @returns {number} bearing en grados
 */
export function calculateBearing(start, end) {
	const startLng = start[0] * Math.PI / 180;
	const startLat = start[1] * Math.PI / 180;
	const endLng = end[0] * Math.PI / 180;
	const endLat = end[1] * Math.PI / 180;

	const dLng = endLng - startLng;
	const y = Math.sin(dLng) * Math.cos(endLat);
	const x = Math.cos(startLat) * Math.sin(endLat) - 
		Math.sin(startLat) * Math.cos(endLat) * Math.cos(dLng);

	let bearing = Math.atan2(y, x) * 180 / Math.PI;
	return (bearing + 360) % 360;
}

/**
 * Genera una ruta de prueba (LineString)
 * @param {Array} center - [lng, lat] punto central
 * @param {number} radius - radio en grados
 * @param {number} points - número de puntos
 * @returns {Object} GeoJSON LineString
 */
export function generateTestRoute(center, radius = 0.01, points = 20) {
	const coordinates = [];
	const angleStep = (2 * Math.PI) / points;

	for (let i = 0; i < points; i++) {
		const angle = i * angleStep;
		const lng = center[0] + radius * Math.cos(angle);
		const lat = center[1] + radius * Math.sin(angle);
		coordinates.push([lng, lat]);
	}

	// Cerrar el círculo
	coordinates.push(coordinates[0]);

	return {
		type: 'Feature',
		properties: {},
		geometry: {
			type: 'LineString',
			coordinates: coordinates
		}
	};
}

/**
 * Genera múltiples rutas de prueba
 * @param {Array} center - [lng, lat] punto central
 * @param {number} count - número de rutas
 * @returns {Array} Array de GeoJSON LineStrings
 */
export function generateMultipleRoutes(center, count = 10) {
	const routes = [];
	const baseRadius = 0.005;

	for (let i = 0; i < count; i++) {
		const angle = (2 * Math.PI * i) / count;
		const routeCenter = [
			center[0] + baseRadius * Math.cos(angle),
			center[1] + baseRadius * Math.sin(angle)
		];
		routes.push(generateTestRoute(routeCenter, baseRadius * 0.5, 15));
	}

	return routes;
}

/**
 * Crea un marcador GeoJSON para un punto
 * @param {Array} coordinates - [lng, lat]
 * @param {Object} properties - propiedades del marcador
 * @returns {Object} GeoJSON Point
 */
export function createMarker(coordinates, properties = {}) {
	return {
		type: 'Feature',
		properties: {
			id: Math.random().toString(36).substr(2, 9),
			...properties
		},
		geometry: {
			type: 'Point',
			coordinates: coordinates
		}
	};
}

/**
 * Carga una imagen desde URL
 * @param {string} url - URL de la imagen
 * @returns {Promise<Image>} Imagen cargada
 */
export function loadImage(url) {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.crossOrigin = 'anonymous';
		img.onload = () => resolve(img);
		img.onerror = reject;
		img.src = url;
	});
}

/**
 * Crea un sprite de imágenes para MapLibre
 * @param {Array} imageUrls - Array de URLs de imágenes
 * @returns {Promise<Object>} Sprite con imágenes
 */
export async function createSprite(imageUrls) {
	const images = {};
	
	for (const url of imageUrls) {
		const name = url.split('/').pop().split('.')[0];
		images[name] = await loadImage(url);
	}
	
	return images;
}

/**
 * Calcula la distancia entre dos puntos geográficos (Haversine)
 * @param {Array} point1 - [lng, lat]
 * @param {Array} point2 - [lng, lat]
 * @returns {number} distancia en metros
 */
export function calculateDistance(point1, point2) {
	const R = 6371000; // Radio de la Tierra en metros
	const dLat = (point2[1] - point1[1]) * Math.PI / 180;
	const dLng = (point2[0] - point1[0]) * Math.PI / 180;
	const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
		Math.cos(point1[1] * Math.PI / 180) * Math.cos(point2[1] * Math.PI / 180) *
		Math.sin(dLng/2) * Math.sin(dLng/2);
	const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
	return R * c;
}

/**
 * Encuentra el punto más cercano en una LineString a una distancia dada
 * @param {Array} coordinates - Array de [lng, lat]
 * @param {number} targetDistance - Distancia objetivo en metros
 * @returns {Object} { point: [lng, lat], index: number, progress: number }
 */
export function findPointAtDistance(coordinates, targetDistance) {
	let accumulatedDistance = 0;
	
	for (let i = 0; i < coordinates.length - 1; i++) {
		const segmentDistance = calculateDistance(coordinates[i], coordinates[i + 1]);
		
		if (accumulatedDistance + segmentDistance >= targetDistance) {
			const progress = (targetDistance - accumulatedDistance) / segmentDistance;
			const point = interpolatePosition(coordinates[i], coordinates[i + 1], progress);
			return {
				point,
				index: i,
				progress: (i + progress) / (coordinates.length - 1)
			};
		}
		
		accumulatedDistance += segmentDistance;
	}
	
	// Si llegamos al final, devolver el último punto
	return {
		point: coordinates[coordinates.length - 1],
		index: coordinates.length - 1,
		progress: 1
	};
}
