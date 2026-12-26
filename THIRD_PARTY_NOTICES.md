# Procedencia y licencias

## OoT: Recompiled

- Repositorio original: https://github.com/JonB-Dev/oot-recompiled
- Autor indicado por el upstream: Jonathan Barnes.
- Licencia: GPL-3.0.
- Revisión consultada para el plan de port: \`3c3b0bdcc410296aa9efef14c7a67f1eaac24655\`.

La arquitectura del upstream se usa como referencia para este port. En esta etapa no se ha copiado ningún archivo de implementación de ese repositorio; \`wasm/bridge.cpp\` y \`src/runtime/mips-reference.js\` son una prueba nueva y limitada.

El upstream indica que sus tablas de símbolos y direcciones se apoyan en el trabajo de zeldaret/oot, pero que no distribuye su árbol de implementación. No se importa el árbol de código fuente de zeldaret/oot a este repositorio.

## N64Recomp

- Repositorio: https://github.com/N64Recomp/N64Recomp
- Licencia indicada por su proyecto: MIT.
- Función: convierte instrucciones de programas N64 a funciones C usando metadatos de símbolos.

## N64ModernRuntime

- Repositorio: https://github.com/N64Recomp/N64ModernRuntime
- Licencia indicada por el upstream OoT: Recompiled: MIT.
- Función: implementa partes del entorno del sistema operativo de N64 usadas por el código recompilado.

## RT64

- Repositorio: https://github.com/rt64/rt64
- Licencia indicada por el upstream OoT: Recompiled: MIT.
- Función: renderizador N64 para ports nativos; requiere una adaptación o sustitución para WebGPU/WebGL.
