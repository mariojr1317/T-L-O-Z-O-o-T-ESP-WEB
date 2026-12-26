# Lector de segmentos de escena (C++ → WebAssembly)

El lector recibe un segmento de escena ya extraído y analiza su estructura binaria usando como referencia el formato documentado en zeldaret/oot.

## Formatos
- Binario sin comprimir.
- Yaz0.
- MIO0.

Entrada y salida descomprimida limitadas a 32 MiB. El archivo se procesa localmente en el navegador.

## Datos identificados
- Comandos de escena de 8 bytes y marcador final.
- Entradas del jugador y listas de actores (16 bytes por entrada).
- Lista de habitaciones (8 bytes por entrada).
- Referencia a lista de spawn.
- Referencia a cabecera de colisión.
- Tipo de forma de habitación: normal, imagen o recortable.

Los punteros segmentados se resuelven dentro del segmento 2 o como offsets reubicados del segmento 0. Otros segmentos se muestran como referencias pendientes. La lista de spawn solo se identifica por su puntero: su tamaño requiere la tabla de entradas de la escena y no se inventa.

## Lo que todavía no hace
No extrae el segmento desde el archivo ROM completo, no carga los archivos de habitación, no decodifica display lists, no convierte colisiones a geometría, no carga esqueletos/texturas y no ejecuta la lógica de Link. Es una herramienta de lectura y validación, no un juego.

## Referencias de formato
- zeldaret/oot/include/scene.h: SceneCmd, ActorEntry, Spawn y comandos.
- zeldaret/oot/include/room.h: RoomShape y RoomList.
- zeldaret/oot/tools/assets/extract/extase_oot64/scene_commands_resource.py: lector de comandos (SPDX CC0-1.0).

El código C++ de este proyecto es una implementación nueva y limitada; no copia la implementación del juego.