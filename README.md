# Ocarina Web — port web basado en recompilación estática

Proyecto experimental para llevar Ocarina of Time al navegador, desarrollando desde GitHub y usando GitHub Actions para compilar WebAssembly.

## Enfoque técnico

Tomamos como referencia el proyecto público original **[OoT: Recompiled](https://github.com/JonB-Dev/oot-recompiled)**, no una copia anterior creada para este repositorio.

La ruta elegida no es traducir todo el C++ a JavaScript a mano:

1. **N64Recomp** toma instrucciones MIPS del programa N64 y genera funciones en C.
2. Las funciones C y las partes del runtime C++ se compilan a **WebAssembly** con Emscripten.
3. **JavaScript** conecta el módulo WASM con el navegador: canvas, teclado, mandos, audio, archivos y ciclo de vida.
4. El renderizador nativo debe sustituirse o portarse a una API compatible con navegador.

La carpeta `wasm/` contiene una prueba ejecutable de C++ → WASM → JavaScript con operaciones MIPS de 32 bits. No es todavía el código recompilado del juego.

## Estado

- [x] Página web e inspector local de cabeceras N64.
- [x] C++ compilado a WebAssembly en GitHub Actions.
- [x] Llamadas JavaScript → WebAssembly verificadas.
- [x] Herramienta original N64Recomp compilada en Linux por GitHub Actions.
- [x] Perfil NTSC-U 1.0 original de OoT Recompiled descargado como referencia de build.
- [ ] Adaptar N64ModernRuntime/librecomp al navegador.
- [ ] Sustituir el backend gráfico de escritorio por WebGPU/WebGL.
- [ ] Preparar un perfil correcto para la ROM NTSC-U 1.1 española.
- [ ] Generar las funciones del juego y probarlas con el runtime web.

**Todavía no es un juego jugable.** El puente WASM es una prueba de interoperabilidad, y el trabajo de N64Recomp es una herramienta host para generar código; todavía no ejecuta el juego dentro de la página.

## Compatibilidad de ROM

El proyecto upstream [JonB-Dev/oot-recompiled](https://github.com/JonB-Dev/oot-recompiled) documenta como objetivo la ROM **NTSC-U 1.0**. Sus tablas de símbolos también están identificadas como `ntsc-1.0`.

La ROM española que ya identificamos está basada en **NTSC-U 1.1**. No usaremos los símbolos 1.0 contra esa ROM. Primero hay que preparar y verificar un perfil de versión correcto para 1.1 y la traducción. El sitio no sube ni incorpora ROMs al resultado publicado.

## GitHub Actions

En cada push a `main`, GitHub ejecuta dos trabajos:

- **Build original N64Recomp:** obtiene OoT Recompiled original y el generador N64Recomp, compila el CLI en Linux y verifica el perfil upstream NTSC-U 1.0.
- **WebAssembly:** ejecuta pruebas JavaScript, compila `wasm/bridge.cpp` a `dist/wasm/oot-bridge.js` y `oot-bridge.wasm`, y ejecuta una prueba real en Node.js contra el WASM.

La publicación de Pages ocurre solo cuando ambos trabajos terminan correctamente. No necesitas instalar Linux, Python ni Emscripten en el Chromebook.

Para publicar, entra en **Settings → Pages** y selecciona **GitHub Actions** como fuente si todavía no está seleccionado.

## Estructura

- `index.html` y `styles.css`: interfaz web.
- `src/main.js`: interacción de la página.
- `src/rom/rom-loader.js`: inspección de cabeceras N64.
- `src/runtime/mips-reference.js`: operaciones de referencia en JavaScript.
- `src/runtime/wasm-bridge.js`: conecta el navegador con el módulo WASM.
- `wasm/bridge.cpp`: prueba C++ compilada a WASM.
- `wasm/PORTING.md`: plan de adaptación del proyecto original.
- `THIRD_PARTY_NOTICES.md`: procedencia y licencias.
- `.github/workflows/pages.yml`: pruebas, compilación y despliegue.

## Editar desde GitHub

Abre un archivo, pulsa el lápiz (**Edit this file**) y guarda con **Commit changes**. Para crear uno nuevo, usa **Add file → Create new file**. Los cambios se compilan automáticamente desde GitHub Actions.
