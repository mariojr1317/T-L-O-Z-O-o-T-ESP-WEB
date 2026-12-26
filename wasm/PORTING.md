# Plan de port del OoT: Recompiled original al navegador

## Fuente upstream seleccionada

- Proyecto: https://github.com/JonB-Dev/oot-recompiled
- Revisión consultada: \`3c3b0bdcc410296aa9efef14c7a67f1eaac24655\`
- Licencia del proyecto: GPL-3.0.
- Motor de recompilación: https://github.com/N64Recomp/N64Recomp (MIT).
- Runtime: https://github.com/N64Recomp/N64ModernRuntime (MIT).
- Renderizador nativo: https://github.com/rt64/rt64 (MIT).

Se toma como referencia el proyecto público original. No se copia su ejecutable ni se incluyen archivos de juego protegidos en la web.

## Por qué no basta con cambiar CPP por JS

El enfoque original es una recompilación estática:

\`ROM MIPS + metadatos de símbolos → N64Recomp → funciones C → compilador nativo\`

Para el navegador, la ruta que vamos a probar es:

\`ROM MIPS + metadatos → N64Recomp → funciones C → Emscripten → WebAssembly → JavaScript\`

No se convierte cada archivo C++ a JavaScript línea por línea. Emscripten compila C/C++ a WASM; JavaScript se encarga de las APIs del navegador y de llamar al módulo.

La prueba de esta etapa (\`bridge.cpp\`) implementa cuatro operaciones MIPS sencillas para comprobar la ABI y la ejecución de WebAssembly. No es una CPU completa, ni el juego recompilado, ni código copiado de OoT.

## Bloques upstream y trabajo de adaptación

| Componente | Papel original | Trabajo para navegador |
|---|---|---|
| N64Recomp | Traduce instrucciones MIPS a C | Mantener la generación C; compilar su salida para WASM |
| Funciones recompiladas | Código de juego generado desde la ROM | Generar en el entorno de build y enlazar al módulo |
| N64ModernRuntime | Hilos, controladores, audio, colas, timers, RSP, VI y DMA | Adaptar sincronización, hilos, audio, input y almacenamiento al entorno web |
| RT64 | Renderiza las listas gráficas N64 | No se puede asumir compatibilidad web; crear/portar backend WebGPU o WebGL |
| SDL / ventanas | Entrada, mandos y ventana nativa | HTML Canvas, Keyboard API y Gamepad API |
| UI nativa | Menús de escritorio | HTML, CSS y JavaScript |

## Bloqueador real del upstream actual

El CMake del repositorio original declara el proyecto exclusivo de Windows y falla intencionalmente si \`WIN32\` no está activo. También integra RT64 en su configuración de escritorio y el backend documentado es Direct3D 12. Por eso no basta con apuntar su CMake a Emscripten.

La adaptación debe aislar el código de juego generado de la capa de plataforma. La ruta WASM reutilizará el modelo de recompilación, pero tendrá su propio frontend web y backend gráfico.

## Versión de ROM

La configuración y los símbolos publicados por el upstream están dirigidos a NTSC-U 1.0. La ROM española identificada para este proyecto está basada en NTSC-U 1.1, por lo que no se debe aplicar la tabla 1.0 a la ROM 1.1.

Antes de recompilar el juego para esa ROM habrá que disponer de un perfil correcto de versión, direcciones, overlays y metadatos. Los archivos ROM seguirán siendo seleccionados por el usuario y no se publicarán dentro de Pages.

## Licencias y procedencia

OoT: Recompiled se distribuye bajo GPL-3.0. N64Recomp, N64ModernRuntime y RT64 declaran licencias propias (MIT en los créditos del upstream). Antes de incorporar archivos derivados del upstream, conservaremos sus avisos, licencia y obligaciones de redistribución. El puente pequeño de esta etapa es código nuevo de este repositorio.
