# Plan de port de la decompilación OoT al navegador

## Fuente principal
- Proyecto: https://github.com/zeldaret/oot
- Revisión de referencia: 9c488d1fc73b1706eeabaf6cda76798161ca1ede
- zeldaret/oot describe su código como una decompilación WIP, no como un port para PC.
- Los recursos necesarios se extraen de una copia del juego aportada por el usuario.

No se usará Ship of Harkinian como motor ni una ROM descargada de una release de OoT Recompiled.

## Estrategia
El código C/C++ compatible se compilará a WebAssembly con Emscripten. JavaScript conectará Canvas, controles, almacenamiento, archivos y audio. El renderizador gráfico N64 tendrá que ser sustituido por WebGL2/WebGPU.

## Hitos del port

1. **Runtime web:** simulación WASM, bucle estable, input y WebGL2 temporal. Completado como prototipo.
2. **Lector de escenas:** comandos, actores, habitaciones y compresión Yaz0/MIO0. Completado.
3. **Extractor DMA:** detectar OoT NTSC-U 1.1, leer la tabla DMA, identificar escenas y exportar habitaciones enlazadas por VROM. Implementado y probado.
4. **Renderizador de escenas:** convertir display lists, texturas, luces y colisiones a WebGL2/WebGPU.
5. **Lógica jugable:** portar por módulos la lógica de juego y actores de la decompilación, sustituyendo dependencias N64.
6. **Runtime completo y pulido:** audio, animaciones, interfaz, guardado, rendimiento y pruebas en ChromeOS.

## Estado actual

Los tres primeros hitos forman una estimación del 50% del plan técnico. Ya se pueden extraer archivos de escena y habitación desde una ROM compatible, pero el mundo original aún no se representa en pantalla y Link no se controla con la lógica original del juego.

La búsqueda actual identifica escenas por estructura, no por el nombre oficial de cada escena. Puede omitir segmentos que no cumplan el patrón y limita el tamaño de los segmentos que analiza.

## ROM y recursos

No se suben ROMs, texturas, modelos ni audio protegidos a GitHub. El archivo permanece en el navegador; los segmentos extraídos se descargan al dispositivo. La tabla DMA en 0x7430 corresponde a la configuración NTSC-U 1.1 fijada en zeldaret/oot; otras revisiones y regiones necesitan sus propios offsets y perfiles.