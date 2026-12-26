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
4. **Renderizador de escenas:** primer conversor de malla y subset F3DEX2 en WebGL2. Prototipo parcial; quedan matrices, texturas y materiales.
5. **Lógica jugable:** portar por módulos la lógica de juego y actores de la decompilación, sustituyendo dependencias N64.
6. **Runtime completo y pulido:** audio, animaciones, interfaz, guardado, rendimiento y pruebas en ChromeOS.

## Estado actual

Los hitos 1–3 están implementados y el hito 4 ya tiene un primer prototipo, por eso la estimación del plan técnico pasa al 75%. No significa que el juego esté al 75%. El visor puede intentar mostrar geometría de una habitación extraída y permitir movimiento/cámara alrededor de ella. El personaje es provisional y la física no usa aún las colisiones del juego.

La búsqueda actual identifica escenas por estructura, no por el nombre oficial de cada escena. Puede omitir segmentos que no cumplan el patrón y limita el tamaño de los segmentos que analiza. El renderizador tampoco reproduce aún el microcódigo gráfico completo: procesa un subconjunto de comandos F3DEX2 y no resuelve todos los punteros/segmentos.

## ROM y recursos

No se suben ROMs, texturas, modelos ni audio protegidos a GitHub. El archivo permanece en el navegador; los segmentos extraídos se descargan al dispositivo. La tabla DMA en 0x7430 corresponde a la configuración NTSC-U 1.1 fijada en zeldaret/oot; otras revisiones y regiones necesitan sus propios offsets y perfiles.