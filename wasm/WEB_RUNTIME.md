# Hito 1 — base del runtime web

Este hito crea un entorno de ejecución nativo de navegador para validar la arquitectura antes de integrar la lógica original de Ocarina of Time.

## Componentes incluidos

- Simulación C++ compilada a WebAssembly (WASM), sin emular la CPU MIPS.
- Bucle de simulación de paso fijo a 60 Hz con límite de recuperación ante pausas o pestañas en segundo plano.
- Lectura de teclado y mandos mediante APIs del navegador.
- Renderizador WebGL2 con geometría temporal creada por el proyecto.
- Movimiento, aceleración, gravedad, salto, límites del área y detección de un objeto.
- Guardado local opcional con localStorage.
- Prueba automatizada del módulo WASM en Node.js.

## Límite de este hito

La escena y el explorador son geometría temporal para probar el runtime. No son modelos, mapas, animaciones ni código de juego original de Ocarina of Time. Todavía no se han portado actores, escenas, colisiones, audio, interfaz ni recursos del proyecto zeldaret/oot. Por tanto, este hito no representa un 15% del contenido jugable original.

## Siguiente etapa

Integrar un primer módulo de lógica de juego compatible con navegador, identificar sus dependencias de plataforma y sustituir de forma incremental las interfaces de N64. Cada módulo deberá tener pruebas reproducibles antes de conectarse a las escenas reales.
