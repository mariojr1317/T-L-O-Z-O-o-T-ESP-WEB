# Ocarina Web — acceso a la compilación recompilada

Esta página es un **portal de lanzamiento** para jugar Ocarina of Time en el navegador con una compilación web basada en **OoT: Recompiled**. Ya no presenta el anterior prototipo de WebGL2 como si fuera el juego.

## Jugar

**[Abrir Ocarina of Time en el navegador](https://n64hub.com/ocarina-of-time/)**

La página de juego está alojada por el proyecto comunitario que adaptó OoT: Recompiled para WebGPU mediante N64Recomp-browser. El código del juego se recompila estáticamente; no es una emulación tradicional de Nintendo 64.

## Compatibilidad conocida

- La compilación web publicada indica que requiere una ROM propia de **Ocarina of Time NTSC-U 1.0**.
- Necesita WebGPU. El README del proyecto web indica Chrome o Edge 113+, o Firefox 141+ en Windows.
- El lanzador pide seleccionar la ROM desde el navegador y la conserva en el almacenamiento local del navegador.
- No se incluye ni se aloja ninguna ROM en este repositorio.

**Importante:** la compatibilidad de una ROM NTSC-U 1.1, de otra región o modificada/traducida no está confirmada. Por eso no afirmo que el archivo español usado en las primeras pruebas funcione con esa compilación.

## Procedencia

- [OoT: Recompiled — proyecto original de JonB-Dev](https://github.com/JonB-Dev/oot-recompiled)
- [oot-recompiled-web — adaptación web comunitaria](https://github.com/n64hub/oot-recompiled-web)
- [N64Recomp-browser — soporte WebGPU/Emscripten](https://github.com/n64hub/N64Recomp-browser)

La página web disponible es un **fork comunitario** de OoT: Recompiled, no una publicación oficial de su autor. El README de ese fork declara GPL-3.0 y explica que no incluye código de juego ni recursos extraídos de una ROM.

## Sobre el prototipo anterior de este repositorio

Los archivos de src/, wasm/ y tests/ conservan el experimento previo de lectura de ROM, extracción DMA y renderizado parcial. Esas pruebas no implementan el juego completo, no sustituyen la recompilación original y ya no se cargan desde la portada. Se mantienen como referencia técnica, no como una promesa de que Ocarina of Time esté implementado aquí.

## Publicación de esta página

GitHub Actions ejecuta las pruebas JavaScript y publica la página de lanzamiento en GitHub Pages. No necesitas instalar herramientas en el Chromebook para abrir el juego externo.
