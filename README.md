# Ocarina Web — port web basado en recompilación estática

Proyecto experimental para llevar Ocarina of Time al navegador, desarrollando desde GitHub y usando GitHub Actions para compilar WebAssembly.

## Enfoque técnico

Tomamos como referencia el proyecto público original **[OoT: Recompiled](https://github.com/JonB-Dev/oot-recompiled)**, no una copia anterior creada para este repositorio.

La ruta elegida no es traducir todo el C++ a JavaScript a mano:

1. **N64Recomp** toma instrucciones MIPS del programa N64 y genera funciones en C.
2. Las funciones C y el runtime C++ se compilan a **WebAssembly** con Emscripten.
3. **JavaScript** conecta el módulo WASM con el navegador: canvas, teclado, mandos, audio, archivos y ciclo de vida.
4. El renderizador nativo debe sustituirse o portarse a una API compatible con navegador.

La carpeta \`wasm/\` contiene una primera prueba ejecutable de C++ → WASM → JavaScript con operaciones MIPS de 32 bits. No es todavía el código recompilado del juego.

## Estado honesto

- [x] Página web base e inspector local de cabeceras N64.
- [x] Prueba de compilación C++ a WebAssembly en GitHub Actions.
- [x] Prueba de llamada JavaScript → WebAssembly.
- [ ] Portar el runtime N64ModernRuntime a navegador.
- [ ] Sustituir el backend gráfico de escritorio por WebGPU/WebGL.
- [ ] Preparar metadatos para la revisión de ROM que queremos soportar.
- [ ] Integrar y probar el código de juego recompilado.

**Todavía no es un juego jugable.** El puente WASM solo demuestra que el código C++ puede ejecutarse desde el navegador.

## Compatibilidad de ROM

El proyecto upstream [JonB-Dev/oot-recompiled](https://github.com/JonB-Dev/oot-recompiled) documenta como objetivo la ROM **NTSC-U 1.0**. Sus tablas de símbolos de OoT también están identificadas como \`ntsc-1.0\`.

Nuestra ROM española se identificó anteriormente como basada en **NTSC-U 1.1**. No debemos intentar compilarla con los símbolos 1.0: primero habrá que preparar y verificar un perfil de símbolos/direcciones compatible con 1.1 y con la traducción. El sitio no sube ni incorpora ROMs al resultado publicado.

## Cómo se construye desde GitHub

En cada push a \`main\`, GitHub Actions:

1. Ejecuta pruebas JavaScript.
2. Construye la página estática.
3. Instala Emscripten en el runner.
4. Compila \`wasm/bridge.cpp\` a \`dist/wasm/oot-bridge.js\` y \`oot-bridge.wasm\`.
5. Ejecuta una prueba en Node.js contra el WebAssembly generado.
6. Prepara el artefacto para GitHub Pages.

No necesitas instalar Linux, Python ni Emscripten en el Chromebook.

Para publicar, entra en **Settings → Pages** y selecciona **GitHub Actions** como fuente.

## Estructura

- \`index.html\` y \`styles.css\`: interfaz web.
- \`src/main.js\`: interacción de la página.
- \`src/rom/rom-loader.js\`: inspección de cabeceras N64.
- \`src/runtime/mips-reference.js\`: operaciones de referencia en JavaScript.
- \`src/runtime/wasm-bridge.js\`: conecta el navegador con el módulo WASM.
- \`wasm/bridge.cpp\`: pequeña prueba C++ compilada a WASM.
- \`wasm/PORTING.md\`: plan de adaptación del proyecto original.
- \`tests/\`: pruebas automáticas.
- \`.github/workflows/pages.yml\`: pruebas, compilación WASM y despliegue.

## Editar desde GitHub

Abre un archivo, pulsa el lápiz (**Edit this file**) y guarda con **Commit changes**. Para crear uno nuevo, usa **Add file → Create new file**. Los cambios se compilan automáticamente desde GitHub Actions.
