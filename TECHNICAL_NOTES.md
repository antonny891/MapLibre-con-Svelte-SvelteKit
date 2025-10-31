# Notas Técnicas - MapLibre Assets Animation

## Arquitectura del Sistema

### Componentes Principales

1. **MapLibreMap.svelte**
   - Componente base que encapsula la instancia de MapLibre GL JS
   - Expone métodos para manipulación del mapa
   - Maneja eventos de carga y movimiento

2. **AnimationControls.svelte**
   - Interfaz de usuario para controlar la animación
   - Permite cambiar método, velocidad y número de marcadores
   - Emite eventos para comunicación con componentes de animación

3. **PerformanceMonitor.svelte**
   - Monitor en tiempo real de FPS y frame time
   - Utiliza `requestAnimationFrame` para medición precisa
   - Muestra información contextual sobre el método activo

### Métodos de Animación

#### 1. SymbolLayer Animation
```javascript
// Estructura de datos GeoJSON
{
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { rotation: 45, icon: 'car-marker' },
      geometry: { type: 'Point', coordinates: [lng, lat] }
    }
  ]
}
```

**Ventajas:**
- Integración nativa con MapLibre
- Aceleración por hardware
- Sincronización automática con zoom/pan

**Limitaciones:**
- Limitado por número de fuentes de datos
- Menos flexibilidad visual

#### 2. HTML Marker Animation
```javascript
// Creación de marcador HTML
const markerElement = document.createElement('div');
const marker = new maplibregl.Marker({ element: markerElement })
  .setLngLat([lng, lat])
  .addTo(map);
```

**Ventajas:**
- Máxima flexibilidad visual
- Fácil personalización con CSS
- Soporte para contenido HTML complejo

**Limitaciones:**
- No se beneficia de aceleración por hardware del mapa
- Rendimiento degradado con muchos marcadores
- Posicionamiento menos preciso

#### 3. Canvas Layer Animation
```javascript
// Renderizado en canvas
ctx.save();
ctx.translate(canvasX, canvasY);
ctx.rotate(rotation);
ctx.drawImage(markerImage, -16, -16, 32, 32);
ctx.restore();
```

**Ventajas:**
- Mejor rendimiento con muchos marcadores
- Control total sobre renderizado
- Aceleración por hardware

**Limitaciones:**
- Implementación más compleja
- Limitado por resolución del canvas
- Requiere manejo manual de viewport

## Algoritmos de Animación

### Interpolación de Posición
```javascript
function interpolatePosition(start, end, progress) {
  return [
    start[0] + (end[0] - start[0]) * progress,
    start[1] + (end[1] - start[1]) * progress
  ];
}
```

### Cálculo de Bearing
```javascript
function calculateBearing(start, end) {
  const dLng = (end[0] - start[0]) * Math.PI / 180;
  const y = Math.sin(dLng) * Math.cos(end[1] * Math.PI / 180);
  const x = Math.cos(start[1] * Math.PI / 180) * Math.sin(end[1] * Math.PI / 180) - 
    Math.sin(start[1] * Math.PI / 180) * Math.cos(end[1] * Math.PI / 180) * Math.cos(dLng);
  
  let bearing = Math.atan2(y, x) * 180 / Math.PI;
  return (bearing + 360) % 360;
}
```

### Interpolación por Distancia
```javascript
function findPointAtDistance(coordinates, targetDistance) {
  let accumulatedDistance = 0;
  
  for (let i = 0; i < coordinates.length - 1; i++) {
    const segmentDistance = calculateDistance(coordinates[i], coordinates[i + 1]);
    
    if (accumulatedDistance + segmentDistance >= targetDistance) {
      const progress = (targetDistance - accumulatedDistance) / segmentDistance;
      const point = interpolatePosition(coordinates[i], coordinates[i + 1], progress);
      return { point, index: i, progress: (i + progress) / (coordinates.length - 1) };
    }
    
    accumulatedDistance += segmentDistance;
  }
  
  return {
    point: coordinates[coordinates.length - 1],
    index: coordinates.length - 1,
    progress: 1
  };
}
```

## Optimizaciones de Rendimiento

### 1. RequestAnimationFrame
- Sincronización con refresh rate del navegador
- Pausa automática cuando la pestaña no está activa
- Mejor rendimiento que `setTimeout`/`setInterval`

### 2. Culling de Viewport
```javascript
// Solo renderizar marcadores visibles
if (canvasX >= 0 && canvasX <= canvas.width && 
    canvasY >= 0 && canvasY <= canvas.height) {
  // Renderizar marcador
}
```

### 3. Reutilización de Objetos
- Evitar creación de objetos en cada frame
- Reutilizar arrays y objetos cuando sea posible
- Usar object pooling para marcadores

### 4. Debouncing de Actualizaciones
- Agrupar actualizaciones de datos
- Evitar actualizaciones innecesarias
- Usar dirty flags para optimizar renders

## Consideraciones de Memoria

### Gestión de Assets
- Cargar imágenes una sola vez
- Reutilizar assets entre marcadores
- Limpiar recursos al destruir componentes

### Limpieza de Eventos
```javascript
onDestroy(() => {
  if (animationId) {
    cancelAnimationFrame(animationId);
  }
  if (map) {
    map.off('render', updateCanvas);
  }
});
```

## Métricas de Rendimiento

### FPS (Frames Per Second)
- Objetivo: 60 FPS
- Mínimo aceptable: 30 FPS
- Medición cada segundo

### Frame Time
- Tiempo de procesamiento por frame
- Objetivo: < 16.67ms (60 FPS)
- Incluye renderizado y cálculos

### Memory Usage
- Monitoreo de uso de memoria
- Detección de memory leaks
- Limpieza proactiva de recursos

## Casos de Uso Recomendados

### Aplicaciones de Tracking
- Vehículos en tiempo real
- Flotas de transporte
- Monitoreo de activos

### Visualizaciones de Datos
- Flujos de tráfico
- Patrones de movimiento
- Análisis temporal

### Juegos y Simulaciones
- Entidades en movimiento
- Efectos visuales
- Animaciones complejas

## Limitaciones Conocidas

1. **Precisión de Posicionamiento**
   - HTML Markers pueden tener offset visual
   - Canvas Layer limitado por resolución

2. **Rendimiento en Dispositivos Móviles**
   - Menor rendimiento en GPUs integradas
   - Limitaciones de memoria

3. **Compatibilidad de Navegadores**
   - Soporte limitado en navegadores antiguos
   - Diferencias en implementación de Canvas

## Próximas Mejoras

1. **WebGL Shaders**
   - Renderizado directo en GPU
   - Efectos visuales avanzados

2. **Web Workers**
   - Cálculos en hilos separados
   - Mejor responsividad de UI

3. **Lazy Loading**
   - Carga bajo demanda de assets
   - Optimización de memoria

4. **Level of Detail (LOD)**
   - Diferentes resoluciones según zoom
   - Optimización automática
