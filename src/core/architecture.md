# Diseño del núcleo N64

Este directorio queda reservado para una implementación de emulación independiente. No se copiará ni adaptará una decompilación de Ocarina of Time.

## Separación prevista

- **Cartridge / bus:** lectura de ROM, mapeo de memoria y acceso a periféricos.
- **CPU R4300i:** registros, instrucciones MIPS III, excepciones e interrupciones.
- **RSP:** unidad vectorial y tareas de audio/gráficos.
- **RDP:** comandos de dibujo, rasterización, Z-buffer y framebuffer.
- **Audio:** procesamiento y mezcla de audio.
- **Input:** mando N64, teclado y Gamepad API.
- **Timing:** ciclos, temporización de vídeo y sincronización de componentes.
- **Frontend:** WebGL 2, Web Audio API y ciclo de vida del navegador.

## Regla de integración

Cada componente debe tener pruebas pequeñas antes de conectarse al resto. No se considerará que el juego funciona solo porque la ROM se pueda abrir o porque se muestre su cabecera.

## Estado

Todavía no existe CPU, RSP, RDP ni un núcleo funcional. El inspector de ROM de la página solo valida el formato de cabecera y normaliza el orden de bytes.
