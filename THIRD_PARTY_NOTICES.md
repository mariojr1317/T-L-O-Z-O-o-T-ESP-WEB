# Procedencia y licencias

## zeldaret/oot — decompilación

- Repositorio: https://github.com/zeldaret/oot
- Revisión verificada: `9c488d1fc73b1706eeabaf6cda76798161ca1ede`.
- Se consultan las definiciones públicas de SceneCmd, ActorEntry, Spawn, RoomList y los identificadores de comandos para implementar lectores binarios independientes.
- La configuración `baseroms/ntsc-1.1/config.yml` documenta el offset `dmadata_start: 0x7430` usado para esta variante.
- No se incorporan archivos de implementación del juego, ROMs ni recursos protegidos.

El README de la decompilación indica que el proyecto no es por sí solo un port de PC y que los recursos necesarios se extraen de una copia del juego. Los lectores y el extractor de este repositorio son implementaciones nuevas; no contienen datos del juego.

## Herramientas de referencia

- N64Recomp: https://github.com/N64Recomp/N64Recomp (MIT, según su repositorio).
- N64ModernRuntime: https://github.com/N64Recomp/N64ModernRuntime (MIT, según los créditos del upstream).
- RT64: https://github.com/rt64/rt64 (MIT, según los créditos del upstream).

Estos proyectos son referencias técnicas opcionales, no la fuente del código de juego de este port.

## Código nuevo

`wasm/web_core.cpp`, `wasm/scene_reader.cpp`, `src/rom/dma-extractor.js`, `src/runtime/web-game.js` y `src/runtime/dma-browser.js` son código desarrollado en este repositorio. Los lectores se basan en estructuras de formato documentadas públicamente; no contienen la implementación del juego.