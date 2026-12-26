# Ocarina Web — port web nativo en desarrollo

Proyecto para llevar la lógica de la decompilación de Ocarina of Time al navegador mediante WebAssembly y APIs web, sin emular una Nintendo 64 dentro de la página.

## Estado técnico: hito 3

**Estimación: 50% del plan técnico de port.** No significa que el 50% del juego original esté completado ni que ya sea jugable.

La página incluye:
- Núcleo de simulación C++ → WASM y escenario temporal WebGL2.
- Controles, cámara, salto, guardado local y bucle fijo de simulación.
- Lector WASM de comandos de escena, actores, entradas del jugador y habitaciones.
- Descompresión local Yaz0 y MIO0 y validación de punteros.
- Inspector de tabla DMA para ROM Ocarina of Time NTSC-U 1.1.
- Búsqueda de escenas candidatas por estructura y enlace de habitaciones mediante sus rangos VROM.
- Descarga local de escenas y habitaciones extraídas, sin enviar la ROM a ningún servidor.
- Pruebas automatizadas de cabeceras, tabla DMA, compresión, escenas y extracción de habitaciones.

## Probar

Página: https://mariojr1317.github.io/T-L-O-Z-O-o-T-ESP-WEB/

1. En **Inspeccionar una ROM**, selecciona tu archivo `.z64`, `.v64` o `.n64`.
2. Si la cabecera corresponde a OoT NTSC-U 1.1, el explorador lee automáticamente la tabla DMA.
3. Revisa las escenas candidatas detectadas y descarga una escena o las habitaciones que tenga asociadas.

El extractor de esta etapa usa el offset de tabla DMA de la configuración NTSC-U 1.1 de zeldaret/oot. No aplica ese offset a otras revisiones o regiones.

## Límites actuales

Ocarina of Time todavía no es jugable: el escenario 3D visible sigue siendo temporal. La búsqueda de escenas es estructural y puede omitir segmentos que no coincidan con el patrón esperado. El extractor entrega archivos de escena y habitación, pero todavía no decodifica las display lists a geometría WebGL2, no convierte las colisiones en física y no ejecuta la lógica real de Link.

El siguiente hito es interpretar la geometría de las escenas, texturas, iluminación y colisiones para mostrar un mapa original en el navegador.

## Fuente

- Decompilación principal: https://github.com/zeldaret/oot
- Revisión fijada para verificación: 9c488d1fc73b1706eeabaf6cda76798161ca1ede
- Configuración NTSC-U 1.1: `baseroms/ntsc-1.1/config.yml` (`dmadata_start: 0x7430`).
- No se incluyen ROMs ni recursos de juego protegidos.

## Compilación

GitHub Actions verifica la fuente pública, ejecuta pruebas, compila los módulos C++ a WebAssembly y publica Pages. No necesitas instalar Linux ni Emscripten en el Chromebook.