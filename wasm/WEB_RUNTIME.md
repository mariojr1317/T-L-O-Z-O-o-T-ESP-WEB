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
- Descompresión Yaz0/MIO0 con límites y comprobaciones de rango.
- Pruebas de datos raw, Yaz0, MIO0 y punteros inválidos.

## Límite
El lector no extrae segmentos desde el archivo ROM, no decodifica display lists ni colisiones y no ejecuta código de juego. El porcentaje mostrado es una estimación del plan de port técnico, no del juego original completado.