# Hitos del runtime web

## Hito 1 — base del runtime
- Simulación C++ compilada a WebAssembly.
- Bucle de simulación de paso fijo a 60 Hz.
- Teclado, mandos, cámara y guardado local.
- Renderizador WebGL2 con geometría temporal de prueba.
- Pruebas automatizadas del núcleo WASM.

La escena es un banco de pruebas; todavía no usa mapas, modelos ni lógica original del juego.

## Hito 2 — lector de segmentos de escena
- Lector C++ compilado a un módulo WASM independiente.
- Reconocimiento de comandos de escena de zeldaret/oot.
- Lectura de entradas del jugador, actores y habitaciones.
- Identificación de referencias de spawn y colisión, y del tipo de forma de habitación.
- Descompresión Yaz0/MIO0 con límites de memoria y comprobaciones de rango.
- Pruebas con segmentos raw, Yaz0, MIO0 y punteros inválidos.

## Hito 3 — extractor de escenas y habitaciones desde ROM
- Reconocimiento de cabecera OoT NTSC-U 1.1 (NZL-E, revisión 1).
- Lectura de la tabla DMA en el offset 0x7430, fijado en la configuración pública de zeldaret/oot.
- Lectura de rangos VROM y ROM, con comprobaciones de límites.
- Descompresión de entradas DMA Yaz0/MIO0.
- Búsqueda de segmentos que coinciden con la estructura de comandos de escena.
- Resolución de las listas de habitaciones mediante sus rangos VROM y asociación con entradas DMA.
- Descarga local de los segmentos de escena y las habitaciones.

## Hito 4 — primer renderizador de habitaciones
- Lectura de cabeceras RoomShapeNormal, RoomShapeCullable y una variante de RoomShapeImage.
- Recorrido acotado de display lists F3DEX2.
- Conversión de G_VTX, G_TRI1, G_TRI2, llamadas G_DL y final de lista a triángulos WebGL2.
- Lectura de la posición y rotación Y de la primera entrada de jugador de la escena.
- Botón para cargar una habitación desde el extractor y usar la cámara/movimiento del runtime.

Este hito es un prototipo parcial: los vértices y triángulos básicos se pueden convertir, pero aún no se interpretan de forma completa las matrices, texturas, materiales, luces originales, segmentos externos ni todos los comandos N64. El avatar continúa siendo una figura provisional y la altura inicial se usa como suelo temporal; las colisiones reales aún no participan en la física.

## Límite
El extractor reconoce escenas por estructura y aún puede omitir segmentos. El porcentaje mostrado es una estimación del plan técnico de port, no del juego original completado.