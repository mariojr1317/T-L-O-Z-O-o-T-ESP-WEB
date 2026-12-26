# Ocarina Web — port web en desarrollo

Proyecto experimental para llevar la lógica de Ocarina of Time a una ejecución web nativa mediante WebAssembly y APIs del navegador. El objetivo es no depender de un emulador N64 dentro de la página.

## Estado del proyecto

**Hito 1: base del runtime web — completado como prototipo técnico (aprox. 15% del plan de port).**

La página ya incluye:
- Un núcleo de simulación C++ compilado a WASM.
- Simulación a paso fijo de 60 Hz, movimiento, gravedad y salto.
- Renderizado 3D temporal con WebGL2.
- Teclado, mandos, cámara, guardado local y detección de un objeto.
- Pruebas automatizadas para el módulo WASM y las operaciones MIPS del puente anterior.

**Importante:** el 15% es una estimación del plan de infraestructura web, no del juego completo. La escena visible es un escenario técnico temporal; no usa recursos ni lógica original de Ocarina of Time. El juego todavía no es jugable.

## Arquitectura objetivo

1. Código de juego de la decompilación, adaptado por módulos a una plataforma compatible con navegador.
2. Runtime web para memoria, actores, temporización, audio, almacenamiento y tareas del juego.
3. Backend gráfico WebGL2/WebGPU que consuma la representación gráfica del juego.
4. Integración de escenas, modelos, animaciones, colisiones e interfaz a partir de recursos aportados localmente por el usuario.
5. Pruebas funcionales y de rendimiento en ChromeOS.

No se convertirá cada archivo C/C++ a JavaScript a mano. El código compatible permanecerá en WASM; JavaScript se ocupará de las APIs web.

## Versión y recursos

La ROM española identificada en el proyecto está basada en NTSC-U 1.1. Los perfiles/símbolos NTSC-U 1.0 de OoT Recompiled no deben aplicarse a esa versión. El sitio no incluye ROMs ni archivos de juego protegidos. Los recursos originales deberán ser aportados y procesados localmente por el usuario cuando se implemente ese flujo.

## Compilación

GitHub Actions ejecuta las pruebas, compila los módulos C++ a WASM con Emscripten y publica la página. No necesitas instalar Linux, Python ni Emscripten en el Chromebook.

## Documentación

- wasm/WEB_RUNTIME.md: alcance del primer hito web.
- wasm/PORTING.md: análisis de arquitectura y adaptación.
- THIRD_PARTY_NOTICES.md: procedencia y licencias.
