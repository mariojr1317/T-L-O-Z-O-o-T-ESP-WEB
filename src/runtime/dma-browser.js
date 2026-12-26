import {
  isSupportedOotUs11,
  parseDmaTable,
  scanDmaScenes,
  extractDmaEntry,
  extractRoomFromScene,
  readScenePlayerEntry
} from "../rom/dma-extractor.js";
import { previewRoomInGame } from "./web-game.js";

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = String(value);
  return node;
}
function hex(value) {
  return "0x" + (value >>> 0).toString(16).toUpperCase().padStart(8, "0");
}
function downloadBytes(bytes, filename) {
  const blob = new Blob([bytes], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function addMetric(parent, label, value) {
  const item = element("div", "dma-metric");
  item.append(element("span", "", label), element("strong", "", value));
  parent.append(item);
}

export function startDmaExtractor() {
  const romPanel = document.querySelector("#rom-panel");
  if (!romPanel || document.querySelector("#dma-extractor")) return null;

  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = new URL("./dma-browser.css", import.meta.url).href;
  document.head.append(style);

  const section = element("section", "dma-extractor workspace");
  section.id = "dma-extractor";
  section.setAttribute("aria-labelledby", "dma-extractor-title");
  section.innerHTML =
    '<div class="section-heading"><div><p class="eyebrow">02 / EXTRACCIÓN DESDE ROM</p>' +
    '<h2 id="dma-extractor-title">Buscador de escenas y habitaciones</h2></div>' +
    '<span class="local-pill">NTSC-U 1.1 · LOCAL</span></div>' +
    '<p class="dma-description">Cuando abras tu ROM en el inspector de arriba, esta herramienta analizará su tabla DMA, buscará segmentos que tengan estructura de escena y enlazará las habitaciones que esas escenas referencian.</p>' +
    '<p id="dma-status" class="status-message" role="status" aria-live="polite">Selecciona primero una ROM compatible en el inspector superior.</p>' +
    '<div id="dma-progress-wrap" class="dma-progress-wrap" hidden><div class="dma-progress-track"><span id="dma-progress-bar"></span></div><p id="dma-progress-text"></p></div>' +
    '<div id="dma-summary" class="dma-summary" hidden><div id="dma-metrics" class="dma-metrics"></div>' +
    '<div class="dma-results-head"><h3>Escenas candidatas</h3><span id="dma-result-count" class="pending-tag"></span></div>' +
    '<div id="dma-scenes" class="dma-scenes"></div></div>' +
    '<p class="dma-privacy">La ROM permanece en memoria local del navegador. No se sube a GitHub ni a un servidor.</p>';

  romPanel.parentNode.insertBefore(section, romPanel.nextSibling);

  const status = section.querySelector("#dma-status");
  const progressWrap = section.querySelector("#dma-progress-wrap");
  const progressBar = section.querySelector("#dma-progress-bar");
  const progressText = section.querySelector("#dma-progress-text");
  const summary = section.querySelector("#dma-summary");
  const metrics = section.querySelector("#dma-metrics");
  const resultCount = section.querySelector("#dma-result-count");
  const scenesContainer = section.querySelector("#dma-scenes");

  let currentRom = null;
  let scanToken = 0;

  function clearResults() {
    summary.hidden = true;
    metrics.replaceChildren();
    scenesContainer.replaceChildren();
    progressWrap.hidden = true;
    progressBar.style.width = "0%";
  }

  function appendSceneCard(scene, romName) {
    const card = element("article", "dma-scene-card");
    const titleRow = element("div", "dma-scene-title-row");
    const title = element("h4", "", "Escena candidata · DMA #" + scene.entry.index);
    const format = element("span", "dma-format", scene.compression);
    titleRow.append(title, format);

    const details = element("p", "dma-scene-meta",
      "VROM " + hex(scene.entry.vromStart) + "–" + hex(scene.entry.vromEnd) +
      " · " + (scene.entry.vromSize / 1024).toFixed(1) + " KiB · " +
      scene.commandCount + " comandos");
    const actions = element("div", "dma-scene-actions");
    const sceneButton = element("button", "dma-download-button", "Descargar escena");
    sceneButton.type = "button";
    sceneButton.addEventListener("click", () => {
      try {
        const extracted = extractDmaEntry(currentRom.bytes, scene.entry);
        downloadBytes(extracted.bytes,
          "oot-scene-dma-" + String(scene.entry.index).padStart(4, "0") + ".zscene");
        status.textContent = "Escena DMA #" + scene.entry.index + " extraída localmente.";
      } catch (error) {
        status.textContent = error instanceof Error ? error.message : "No se pudo extraer la escena.";
      }
    });
    actions.append(sceneButton);

    const roomPanel = element("div", "dma-room-list");
    roomPanel.append(element("strong", "", "Habitaciones referenciadas: " + scene.rooms.length));
    if (scene.rooms.length === 0) {
      roomPanel.append(element("p", "dma-muted", "Esta escena no declaró habitaciones en su lista."));
    } else {
      for (const room of scene.rooms) {
        const row = element("div", "dma-room-row");
        const roomName = element("span", "",
          "Habitación " + room.index + " · " + hex(room.vromStart) + "–" + hex(room.vromEnd));
        row.append(roomName);
        if (room.dmaEntry) {
          const button = element("button", "dma-room-button", "Descargar");
          button.type = "button";
          button.addEventListener("click", () => {
            try {
              const bytes = extractRoomFromScene(currentRom.bytes, room);
              downloadBytes(bytes,
                "oot-scene-" + String(scene.entry.index).padStart(4, "0") +
                "-room-" + String(room.index).padStart(2, "0") + ".zroom");
              status.textContent = "Habitación " + room.index + " extraída localmente.";
            } catch (error) {
              status.textContent = error instanceof Error ? error.message : "No se pudo extraer la habitación.";
            }
          });
          row.append(button);
          const previewButton = element("button", "dma-preview-button", "Probar en el juego");
          previewButton.type = "button";
          previewButton.addEventListener("click", () => {
            try {
              const sceneBytes = extractDmaEntry(currentRom.bytes, scene.entry).bytes;
              const roomBytes = extractRoomFromScene(currentRom.bytes, room);
              const spawn = readScenePlayerEntry(sceneBytes);
              const geometry = previewRoomInGame(roomBytes, {
                label: "Escena DMA #" + scene.entry.index + " · Habitación " + room.index,
                spawn
              });
              document.querySelector("#runtime-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
              status.textContent = geometry
                ? "Habitación enviada al renderizador WebGL2."
                : "La habitación quedó en cola para el renderizador.";
            } catch (error) {
              status.textContent = error instanceof Error ? error.message : "No se pudo preparar la vista de esta habitación.";
            }
          });
          row.append(previewButton);
        } else {
          row.append(element("span", "dma-unmatched", "Sin entrada DMA exacta"));
        }
        roomPanel.append(row);
      }
    }

    card.append(titleRow, details, actions, roomPanel);
    scenesContainer.append(card);
  }

  async function inspect(normalizedBytes, romInfo, filename) {
    const token = ++scanToken;
    currentRom = null;
    clearResults();

    if (!isSupportedOotUs11(romInfo)) {
      status.textContent =
        "La cabecera indica " + (romInfo.gameCode || "un juego desconocido") +
        ", región " + (romInfo.countryCode || "?") + ", revisión " + romInfo.revision +
        ". El extractor DMA de esta etapa es específico para Ocarina of Time NTSC-U 1.1.";
      return;
    }
    if (!(normalizedBytes instanceof Uint8Array)) {
      status.textContent = "No se pudo mantener la ROM normalizada en memoria.";
      return;
    }

    currentRom = { bytes: normalizedBytes, filename, info: romInfo };
    status.textContent = "Leyendo la tabla DMA en 0x00007430…";
    let entries;
    try {
      entries = parseDmaTable(normalizedBytes);
    } catch (error) {
      currentRom = null;
      status.textContent = error instanceof Error ? error.message : "No se pudo leer la tabla DMA.";
      return;
    }

    progressWrap.hidden = false;
    progressBar.style.width = "0%";
    progressText.textContent = "Buscando segmentos de escena en " + entries.length + " entradas DMA…";
    status.textContent = "Tabla DMA válida · iniciando análisis de segmentos…";

    try {
      const result = await scanDmaScenes(normalizedBytes, entries, {
        maxEntries: 2048,
        maxSegmentBytes: 8 * 1024 * 1024,
        onProgress(done, total, found) {
          if (token !== scanToken) return;
          const percent = total === 0 ? 100 : (done / total) * 100;
          progressBar.style.width = percent.toFixed(1) + "%";
          progressText.textContent =
            "Analizadas " + done + "/" + total + " entradas · " + found + " escenas candidatas";
        }
      });
      if (token !== scanToken) return;

      metrics.replaceChildren();
      addMetric(metrics, "ROM", filename);
      addMetric(metrics, "Versión", "NTSC-U 1.1");
      addMetric(metrics, "Tabla DMA", "0x00007430");
      addMetric(metrics, "Entradas", entries.length);
      addMetric(metrics, "Escenas candidatas", result.scenes.length);
      addMetric(metrics, "Escaneo", result.scannedEntries + "/" + result.totalEntries);
      addMetric(metrics, "Entradas grandes", result.skippedLargeEntries);

      scenesContainer.replaceChildren();
      const displayScenes = result.scenes.slice(0, 100);
      for (const scene of displayScenes) appendSceneCard(scene, filename);
      if (result.scenes.length > displayScenes.length) {
        scenesContainer.append(element("p", "dma-muted",
          "Se muestran las primeras 100 escenas candidatas de " + result.scenes.length + "."));
      }
      if (result.scenes.length === 0) {
        scenesContainer.append(element("p", "dma-muted",
          "No aparecieron segmentos que cumplan la estructura de escena. Puede que el archivo no use esta variante o que la tabla esté modificada."));
      }
      resultCount.textContent = result.scenes.length + " encontradas";
      summary.hidden = false;
      progressBar.style.width = "100%";
      progressText.textContent = "Análisis completado.";
      status.textContent = "ROM analizada localmente. Puedes descargar cada escena y sus habitaciones.";
    } catch (error) {
      if (token !== scanToken) return;
      currentRom = null;
      status.textContent = error instanceof Error ? error.message : "Falló el análisis DMA.";
    }
  }

  return { inspect };
}
