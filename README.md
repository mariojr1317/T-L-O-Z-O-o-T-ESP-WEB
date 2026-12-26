# Ocarina Web — port web nativo en desarrollo

Proyecto para llevar la lógica de la decompilación de Ocarina of Time al navegador mediante WebAssembly y APIs web, sin emular una Nintendo 64 dentro de la página.

## Estado técnico: hito 4

**Estimación: 75% del plan técnico de port.** Es una estimación de avance de la infraestructura, no significa que el 75% del juego original esté completado. Ya existe una primera ruta para cargar una habitación de la ROM y convertir parte de su geometría a WebGL2.

La página incluye:
- Núcleo de simulación C++ → WASM y escenario temporal WebGL2.
- Controles, cámara, salto, guardado local y bucle fijo de simulación.
- Lector WASM de comandos de escena, actores, entradas del jugador y habitaciones.
- Descompresión local Yaz0 y MIO0 y validación de punteros.
- Inspector de tabla DMA para ROM Ocarina of Time NTSC-U 1.1.
- Búsqueda de escenas candidatas por estructura y enlace de habitaciones mediante sus rangos VROM.
- Descarga local de escenas y habitaciones extraídas, sin enviar la ROM a ningún servidor.
- Primer parser de cabeceras de malla y display lists F3DEX2 para habitaciones normales, cullables y una variante de imagen.
- Conversión de vértices, colores/normales y triángulos a buffers WebGL2.
- Botón **Probar en el juego** para cargar una habitación, usar la entrada de jugador de la escena como spawn y explorarla con WASD, salto y cámara.
- Pruebas automatizadas del parser de malla y de spawn de altura/coordenadas extendidas.

## Probar

Página: https://mariojr1317.github.io/T-L-O-Z-O-o-T-ESP-WEB/

1. En **Inspeccionar una ROM**, selecciona tu archivo `.z64`, `.v64` o `.n64`.
2. Si la cabecera corresponde a OoT NTSC-U 1.1, el explorador lee automáticamente la tabla DMA.
3. En una escena candidata, localiza una habitación con entrada DMA y pulsa **Probar en el juego**.
4. La página intentará convertir su geometría y cargarla en el canvas. Usa **WASD** o las flechas para moverte, **Espacio** para saltar y arrastra dentro de la vista para girar la cámara.

El extractor de esta etapa usa el offset de tabla DMA de la configuración NTSC-U 1.1 de zeldaret/oot. No aplica ese offset a otras revisiones o regiones.

## Límites actuales

Esto todavía no es una versión completa de Ocarina of Time. El primer renderizador interpreta solo un subconjunto de F3DEX2: carga de vértices, triángulos y llamadas básicas a display lists. No resuelve de forma general matrices, texturas, materiales, segmentos externos ni todos los comandos gráficos; por eso algunas habitaciones pueden salir incompletas o no cargar.

El personaje que aparece es un marcador de prueba, no el modelo original de Link. La física sigue siendo provisional: usa una altura de spawn fija como suelo temporal, sin leer aún la malla de colisión. No están portados los actores, enemigos, objetos, puertas, eventos, sonido ni la lógica original de juego. La búsqueda de escenas sigue siendo heurística y puede omitir segmentos.

El siguiente trabajo importante es completar matrices y texturas, leer colisiones reales y conectar la lógica de movimiento/actores de la decompilación.

## Fuente

- Decompilación principal: https://github.com/zeldaret/oot
- Revisión fijada para verificación: 9c488d1fc73b1706eeabaf6cda76798161ca1ede
- Configuración NTSC-U 1.1: `baseroms/ntsc-1.1/config.yml` (`dmadata_start: 0x7430`).
- No se incluyen ROMs ni recursos de juego protegidos.

## Compilación

GitHub Actions verifica la fuente pública, ejecuta pruebas, compila los módulos C++ a WebAssembly y publica Pages. No necesitas instalar Linux ni Emscripten en el Chromebook.