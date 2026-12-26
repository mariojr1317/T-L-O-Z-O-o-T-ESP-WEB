# Plan de port de la decompilación OoT al navegador

## Fuente principal
- Proyecto: https://github.com/zeldaret/oot
- Revisión de referencia: 9c488d1fc73b1706eeabaf6cda76798161ca1ede
- zeldaret/oot describe su código como una decompilación WIP, no como un port para PC.
- Los recursos necesarios se extraen de una copia del juego aportada por el usuario.

No se usará Ship of Harkinian como motor ni una ROM descargada de una release de OoT Recompiled.

## Estrategia
El código C/C++ compatible se compilará a WebAssembly con Emscripten. JavaScript conectará Canvas, controles, almacenamiento, archivos y audio. El renderizador gráfico N64 tendrá que ser sustituido por WebGL2/WebGPU.

## Hitos
1. Runtime web de prueba: simulación WASM, bucle estable, input y WebGL2 temporal.
2. Lector de segmentos: comandos, actores, habitaciones y compresión Yaz0/MIO0.
3. Extracción local de datos desde ROM y resolución de segmentos.
4. Adaptación de geometría/display lists, texturas, iluminación y colisiones a WebGL2/WebGPU.
5. Port incremental de la lógica de juego y actores desde zeldaret/oot.
6. Audio, animaciones, interfaz, guardado y sincronización.
7. Pruebas y optimización en ChromeOS.

## Estado
El hito 2 reconoce metadatos de un segmento de escena ya extraído. No carga todavía un mundo de juego, no interpreta toda la estructura de la escena y no ejecuta al jugador original. El porcentaje es una estimación del trabajo técnico, no del contenido jugable.

## ROM y recursos
No se suben ROMs, texturas, modelos ni audio protegidos a GitHub. Los segmentos deben proceder de una copia del usuario y procesarse localmente. La versión de ROM y los perfiles de direcciones deben coincidir; los símbolos NTSC-U 1.0 no deben aplicarse a una ROM NTSC-U 1.1.