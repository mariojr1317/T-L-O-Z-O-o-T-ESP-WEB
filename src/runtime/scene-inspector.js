const COMMANDS = [
  "Entradas del jugador", "Lista de actores", "Sin uso (02)", "Cabecera de colisión",
  "Lista de habitaciones", "Viento", "Lista de spawn", "Archivos especiales",
  "Comportamiento de habitación", "Comando 09", "Forma de habitación", "Lista de objetos",
  "Lista de luces", "Rutas", "Actores de transición", "Ajustes de luz ambiental",
  "Hora", "Cielo", "Desactivar cielo/sol", "Salidas", "Fin", "Sonido",
  "Eco", "Cutscene", "Cabeceras alternativas", "Ajustes varios"
];
const ERRORS = {
  "-1": "Tamaño de archivo no válido (de 8 bytes a 32 MiB).",
  "-2": "Bytes reservados de un comando no son cero.",
  "-3": "No se encontró el marcador final de la escena.",
  "-4": "Un puntero apunta fuera del segmento.",
  "-5": "La escena supera los límites de entradas admitidas.",
  "-6": "El marcador final no tiene los valores esperados.",
  "-7": "Comando o forma de habitación desconocidos.",
  "-8": "Bloque Yaz0/MIO0 truncado o no válido."
};
let modulePromise;

function node(tag, className, value) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (value !== undefined) result.textContent = String(value);
  return result;
}
function hex(value, digits) {
  return "0x" + (value >>> 0).toString(16).toUpperCase().padStart(digits || 4, "0");
}
function loadModule() {
  if (!modulePromise) {
    modulePromise = import("../../wasm/oot-scene-reader.js").then(function (module) {
      return module.default();
    });
  }
  return modulePromise;
}
function addMetric(parent, label, value) {
  const item = node("div", "scene-metric");
  item.append(node("span", "", label), node("strong", "", value));
  parent.append(item);
}
function addListItem(parent, title, detail) {
  const item = node("li", "scene-list-item");
  item.append(node("strong", "", title), node("span", "", detail));
  parent.append(item);
}
function showResult(core, file) {
  const summary = document.querySelector("#scene-summary");
  const metrics = document.querySelector("#scene-metrics");
  const commands = document.querySelector("#scene-commands");
  const actors = document.querySelector("#scene-actors");
  const rooms = document.querySelector("#scene-rooms");
  metrics.replaceChildren(); commands.replaceChildren(); actors.replaceChildren(); rooms.replaceChildren();

  const commandCount = core._oot_scene_get_command_count();
  const actorCount = core._oot_scene_get_actor_count();
  const roomCount = core._oot_scene_get_room_count();
  const compression = core._oot_scene_is_compressed();
  const shape = core._oot_scene_get_room_shape();

  addMetric(metrics, "Archivo", file.name);
  addMetric(metrics, "Tamaño original", (file.size / 1024).toFixed(1) + " KiB");
  addMetric(metrics, "Compresión", compression === 1 ? "Yaz0" : compression === 2 ? "MIO0" : "Ninguna");
  addMetric(metrics, "Tamaño desc.", (core._oot_scene_get_decoded_size() / 1024).toFixed(1) + " KiB");
  addMetric(metrics, "Comandos", commandCount);
  addMetric(metrics, "Entradas jugador", core._oot_scene_get_player_entry_count());
  addMetric(metrics, "Actores", actorCount);
  addMetric(metrics, "Habitaciones", roomCount);
  addMetric(metrics, "Spawn", core._oot_scene_has_spawn_list() ? hex(core._oot_scene_get_spawn_pointer(), 8) : "No indicado");
  addMetric(metrics, "Colisión", core._oot_scene_has_collision() ? "Referencia presente" : "No indicada");
  addMetric(metrics, "Forma", shape < 0 ? "No indicada" : ["Normal", "Imagen", "Recortable"][shape]);
  addMetric(metrics, "Refs. pendientes", core._oot_scene_get_unresolved_pointer_count());

  for (let i = 0; i < commandCount; i++) {
    const id = core._oot_scene_get_command_id(i);
    const count = core._oot_scene_get_command_count_field(i);
    const data = core._oot_scene_get_command_data(i) >>> 0;
    addListItem(commands, hex(id, 2) + " · " + (COMMANDS[id] || "Comando"),
      "cantidad=" + count + " · data=" + hex(data, 8));
  }
  for (let i = 0; i < Math.min(actorCount, 100); i++) {
    const role = core._oot_scene_actor_is_player(i) ? "Entrada jugador" : "Actor";
    const pos = [core._oot_scene_get_actor_x(i), core._oot_scene_get_actor_y(i), core._oot_scene_get_actor_z(i)].join(", ");
    const rot = [core._oot_scene_get_actor_rot_x(i), core._oot_scene_get_actor_rot_y(i), core._oot_scene_get_actor_rot_z(i)].join(", ");
    const params = core._oot_scene_get_actor_params(i) & 0xFFFF;
    addListItem(actors, role + " · ID " + hex(core._oot_scene_get_actor_id(i), 4),
      "Pos (" + pos + ") · Rot (" + rot + ") · Params " + hex(params, 4));
  }
  if (!actorCount) actors.append(node("p", "scene-hint", "No hay entradas de actores accesibles."));
  if (actorCount > 100) actors.append(node("p", "scene-hint", "Se muestran los primeros 100 de " + actorCount + " actores."));
  for (let i = 0; i < roomCount; i++) {
    addListItem(rooms, "Habitación " + i,
      hex(core._oot_scene_get_room_start(i), 8) + " → " + hex(core._oot_scene_get_room_end(i), 8));
  }
  if (!roomCount) rooms.append(node("p", "scene-hint", "No hay habitaciones accesibles."));
  summary.hidden = false;
}

export function startSceneInspector() {
  if (document.querySelector("#scene-inspector")) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("./scene-inspector.css", import.meta.url).href;
  document.head.append(link);

  const section = node("section", "workspace scene-workspace");
  section.id = "scene-inspector";
  section.setAttribute("aria-labelledby", "scene-inspector-title");
  section.innerHTML =
    '<div class="section-heading"><div><p class="eyebrow">02 / DATOS DE LA DECOMPILACIÓN</p>' +
    '<h2 id="scene-inspector-title">Lector de segmentos de escena</h2></div><span class="local-pill">C++ · WASM · LOCAL</span></div>' +
    '<div class="dropzone scene-dropzone"><div class="upload-icon" aria-hidden="true">⌁</div>' +
    '<h3>Abre un segmento de escena extraído</h3>' +
    '<p>Acepta binario sin comprimir, Yaz0 o MIO0. No selecciones aquí la ROM completa: el lector recibe un segmento ya extraído.</p>' +
    '<label class="file-button" for="scene-file">Seleccionar segmento</label>' +
    '<input id="scene-file" type="file" accept=".bin,.zscene,.scene,.mio0,.yaz0,application/octet-stream">' +
    '<p class="privacy-note">Se procesa en WebAssembly dentro de este navegador. No se envía a ningún servidor.</p></div>' +
    '<p id="scene-status" class="status-message" role="status" aria-live="polite">Esperando un segmento local de escena.</p>' +
    '<div id="scene-summary" class="scene-summary" hidden><div id="scene-metrics" class="scene-metrics"></div>' +
    '<div class="scene-data-grid"><article class="scene-data-card"><h3>Comandos de escena</h3><ol id="scene-commands" class="scene-list"></ol></article>' +
    '<article class="scene-data-card"><h3>Entradas de jugador y actores</h3><ol id="scene-actors" class="scene-list"></ol></article>' +
    '<article class="scene-data-card"><h3>Habitaciones</h3><ol id="scene-rooms" class="scene-list"></ol></article></div></div>';

  const runtime = document.querySelector(".runtime");
  if (runtime && runtime.parentNode) runtime.parentNode.insertBefore(section, runtime);
  else document.querySelector("main")?.append(section);

  const input = section.querySelector("#scene-file");
  const status = section.querySelector("#scene-status");
  const summary = section.querySelector("#scene-summary");
  input.addEventListener("change", async function () {
    const file = input.files && input.files[0];
    if (!file) return;
    summary.hidden = true;
    if (file.size < 8 || file.size > 32 * 1024 * 1024) {
      status.textContent = ERRORS["-1"];
      return;
    }
    status.textContent = "Leyendo segmento local y cargando WebAssembly…";
    try {
      const data = new Uint8Array(await file.arrayBuffer());
      const core = await loadModule();
      const pointer = core._malloc(data.length);
      if (!pointer) throw new Error("No hay memoria suficiente para leer el segmento.");
      let result;
      try {
        core.HEAPU8.set(data, pointer);
        result = core._oot_scene_load(pointer, data.length);
      } finally {
        core._free(pointer);
      }
      if (result !== 1) {
        status.textContent = ERRORS[String(result)] || "Error del lector: " + result;
        return;
      }
      showResult(core, file);
      const format = core._oot_scene_is_compressed() === 1 ? "Yaz0" :
        core._oot_scene_is_compressed() === 2 ? "MIO0" : "sin comprimir";
      status.textContent = "Segmento reconocido (" + format + "). Procesado solo en este navegador.";
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : "No se pudo leer el segmento.";
    }
  });
}
