import { normalizeRomBytes, inspectNormalizedRom, formatBytes } from "./rom/rom-loader.js";
import { loadOotWasmBridge } from "./runtime/wasm-bridge.js";
import * as MipsReference from "./runtime/mips-reference.js";
import { startWebGame } from "./runtime/web-game.js";
import { startSceneInspector } from "./runtime/scene-inspector.js";
import { startDmaExtractor } from "./runtime/dma-browser.js";

const fileInput = document.querySelector("#rom-file");
const dropzone = document.querySelector("#dropzone");
const status = document.querySelector("#status");
const panel = document.querySelector("#rom-panel");
const details = document.querySelector("#rom-details");
const formatTag = document.querySelector("#rom-format");
const wasmStatus = document.querySelector("#wasm-status");
const wasmTestButton = document.querySelector("#wasm-test");
const wasmResult = document.querySelector("#wasm-result");
const dmaExtractor = startDmaExtractor();

function setStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("error", isError);
}

function addDetail(label, value) {
  const wrapper = document.createElement("div");
  wrapper.className = "detail";

  const term = document.createElement("dt");
  term.textContent = label;

  const description = document.createElement("dd");
  description.textContent = String(value);

  wrapper.append(term, description);
  details.append(wrapper);
}

async function inspectFile(file) {
  if (!file) return;

  panel.hidden = true;
  setStatus("Leyendo la cabecera en este navegador…");

  try {
    const buffer = await file.arrayBuffer();
    const normalized = normalizeRomBytes(buffer);
    const rom = inspectNormalizedRom(normalized.bytes, normalized.byteOrder);

    details.replaceChildren();
    addDetail("Nombre del archivo", file.name);
    addDetail("Título de la cabecera", rom.title);
    addDetail("Código del juego", rom.gameCode);
    addDetail("Región detectada", rom.region + " (" + rom.countryCode + ")");
    addDetail("Revisión", rom.revision);
    addDetail("Tamaño", formatBytes(rom.size));
    addDetail("Orden de bytes", rom.byteOrder);
    addDetail("CRC1", rom.crc1);
    addDetail("CRC2", rom.crc2);

    formatTag.textContent = file.name.split(".").pop().toUpperCase();
    panel.hidden = false;
    setStatus("Cabecera leída correctamente. El archivo no salió de tu dispositivo.");
    if (dmaExtractor) {
      await dmaExtractor.inspect(normalized.bytes, rom, file.name);
    }
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "No se pudo leer el archivo.", true);
  }
}

fileInput.addEventListener("change", () => {
  inspectFile(fileInput.files && fileInput.files[0]);
});

dropzone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropzone.classList.add("dragover");
});

dropzone.addEventListener("dragleave", () => {
  dropzone.classList.remove("dragover");
});

dropzone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropzone.classList.remove("dragover");
  const file = event.dataTransfer && event.dataTransfer.files[0];
  if (file) inspectFile(file);
});

let wasmBridge = null;

async function initializeWasmBridge() {
  try {
    wasmBridge = await loadOotWasmBridge();
    wasmStatus.textContent = "WebAssembly listo";
    wasmStatus.classList.add("ready");
    wasmTestButton.disabled = false;
    wasmResult.textContent = "Módulo C++ cargado. Ejecuta la prueba para comparar resultados.";
  } catch (error) {
    wasmStatus.textContent = "Módulo no disponible";
    wasmStatus.classList.add("error");
    wasmResult.textContent = "La página necesita la compilación WASM de GitHub Actions. " +
      (error instanceof Error ? error.message : "");
  }
}

function runWasmChecks() {
  if (!wasmBridge) return;

  const checks = [
    {
      name: "ADDIU con inmediato -4",
      wasm: wasmBridge.addiu(0x100, 0xfffc),
      js: MipsReference.addiu32(0x100, 0xfffc)
    },
    {
      name: "ORI con inmediato 0x34AB",
      wasm: wasmBridge.ori(0x12000000, 0x34ab),
      js: MipsReference.ori32(0x12000000, 0x34ab)
    },
    {
      name: "LUI con inmediato 0x1234",
      wasm: wasmBridge.lui(0x1234),
      js: MipsReference.lui32(0x1234)
    },
    {
      name: "Extensión de signo 0x8001",
      wasm: wasmBridge.signExtend16(0x8001),
      js: MipsReference.signExtend16(0x8001)
    }
  ];

  const failed = checks.filter((check) => check.wasm !== check.js);
  if (failed.length === 0) {
    wasmResult.textContent = "4/4 correctas: C++/WASM coincide con JavaScript.";
    wasmResult.classList.add("success");
    wasmResult.classList.remove("error");
  } else {
    wasmResult.textContent = "Falló: " + failed.map((check) => check.name).join(", ");
    wasmResult.classList.add("error");
    wasmResult.classList.remove("success");
  }
}

wasmTestButton.addEventListener("click", runWasmChecks);
initializeWasmBridge();
startWebGame();
startSceneInspector();
