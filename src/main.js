import { inspectRom, formatBytes } from "./rom/rom-loader.js";

const fileInput = document.querySelector("#rom-file");
const dropzone = document.querySelector("#dropzone");
const status = document.querySelector("#status");
const panel = document.querySelector("#rom-panel");
const details = document.querySelector("#rom-details");
const formatTag = document.querySelector("#rom-format");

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
    const rom = inspectRom(buffer);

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
