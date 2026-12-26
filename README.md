# Ocarina Web — port web nativo en desarrollo

Proyecto para llevar la lógica de la decompilación de Ocarina of Time al navegador mediante WebAssembly y APIs web, sin emular una Nintendo 64 dentro de la página.

## Estado técnico: hito 2

**Estimación: 25% del plan técnico de port.** No significa que el 25% del juego original esté completado ni que ya sea jugable.

La página incluye:
- Núcleo de simulación C++ → WASM y escenario temporal WebGL2.
- Controles, cámara, salto, guardado local y bucle fijo de simulación.
- Lector C++ → WASM de comandos de escenas basado en las estructuras públicas de zeldaret/oot.
- Lectura de entradas del jugador, actores, habitaciones y referencias de spawn/colisión.
- Descompresión local Yaz0 y MIO0, límites de memoria y validaciones de punteros.
- Pruebas automatizadas con segmentos sintéticos comprimidos y sin comprimir.

## Probar

Página: https://mariojr1317.github.io/T-L-O-Z-O-o-T-ESP-WEB/

En la sección **Lector de segmentos de escena**, selecciona un segmento ya extraído (no la ROM completa). El archivo se procesa dentro del navegador y no se sube al repositorio.

## Límites actuales

Ocarina of Time todavía no es jugable: la escena 3D visible sigue siendo temporal. El lector no extrae automáticamente datos del ROM, no renderiza display lists, no prepara colisiones y no ejecuta la lógica real del jugador. El próximo hito es un extractor local para los segmentos de la ROM y el inicio de un port de módulos reales de la decompilación.

## Fuente

- Decompilación principal: https://github.com/zeldaret/oot
- Revisión fijada para verificación: 9c488d1fc73b1706eeabaf6cda76798161ca1ede
- No se incluyen ROMs ni recursos de juego protegidos.
- La compatibilidad debe respetar la versión exacta del ROM y sus direcciones.

## Compilación

GitHub Actions verifica la fuente pública, ejecuta pruebas, compila los módulos C++ a WebAssembly y publica Pages. No necesitas instalar Linux ni Emscripten en el Chromebook.