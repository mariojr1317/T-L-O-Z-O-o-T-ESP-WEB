# Arquitectura: recompilación estática + WebAssembly

La estrategia del proyecto sigue el enfoque de OoT: Recompiled original:

1. La ROM N64 contiene instrucciones MIPS.
2. N64Recomp, con su archivo de configuración y metadatos de símbolos, genera funciones C equivalentes a las instrucciones.
3. Emscripten compila el C generado y las partes portadas del runtime C++ a WebAssembly.
4. JavaScript conecta el módulo WASM con APIs del navegador: canvas, teclado, Gamepad, audio, almacenamiento y ciclo de vida de la página.

No convertiremos cada archivo C++ a JavaScript manualmente. La mayor parte de la lógica puede seguir en C/C++ dentro de WASM; JS será la capa de integración con Chrome.

## Componentes upstream y adaptación

- **N64Recomp:** recompiler MIPS a C. La generación C debe ejecutarse en el entorno de construcción con los metadatos correctos.
- **Funciones de juego generadas:** resultado dependiente de la ROM/version y símbolos. Se generan durante el build; no se debe incluir una ROM protegida en el sitio publicado.
- **N64ModernRuntime / librecomp:** servicios de sistema N64, overlays, PI DMA, save RAM, hilos, colas, temporizadores, audio y tareas RSP. Requieren una capa de plataforma web y sustitución de servicios no disponibles en browser.
- **RT64:** renderer para builds nativas. No es compatible directamente con WebGL/WebGPU por solo cambiar el compilador; hay que portar un backend o implementar uno web que consuma las listas gráficas N64.
- **SDL, ventana y UI nativa:** sustituir por HTML, Canvas, Keyboard API y Gamepad API.

## Prueba de interoperabilidad

`wasm/bridge.cpp` contiene funciones didácticas independientes para ADDIU, ORI, LUI y extensión de signo. Emscripten las compila a `.wasm`; `src/runtime/wasm-bridge.js` las llama y `src/runtime/mips-reference.js` proporciona resultados de referencia.

Esta prueba verifica el trayecto C++ → WASM → JS, no es la CPU completa ni ejecuta el código del juego.

## Compatibilidad de versiones

El upstream OoT: Recompiled consultado usa perfiles y símbolos NTSC-U 1.0. La ROM española identificada para este proyecto está basada en NTSC-U 1.1. No se deben reutilizar los símbolos 1.0 para recompilar la 1.1. Hace falta construir y comprobar un perfil de versión correcto antes de generar funciones del juego.

## Sistemas pendientes

1. Aislar el código generado por N64Recomp para compilarlo a WASM.
2. Adaptar las interfaces de N64ModernRuntime/librecomp a ejecución single-thread o workers según soporte real del navegador.
3. Implementar el backend gráfico para WebGPU/WebGL y la gestión de listas RDP/RSP.
4. Conectar audio, input y persistencia del navegador.
5. Integrar únicamente después el código generado para la ROM y perfil compatibles.

El upstream desktop actual está configurado para Windows y D3D12. Su CMake no es un build web listo: el port debe separar juego/runtime de la capa nativa.
