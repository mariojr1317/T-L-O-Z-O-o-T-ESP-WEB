const MAGIC_Z64 = [0x80, 0x37, 0x12, 0x40];
const MAGIC_V64 = [0x37, 0x80, 0x40, 0x12];
const MAGIC_N64 = [0x40, 0x12, 0x37, 0x80];

function startsWithBytes(bytes, signature) {
  return signature.every((value, index) => bytes[index] === value);
}

function decodeText(bytes) {
  return new TextDecoder("ascii").decode(bytes).replace(/\0/g, "").trim();
}

function readHex32(bytes, offset) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return "0x" + view.getUint32(offset, false).toString(16).padStart(8, "0").toUpperCase();
}

export function normalizeRomBytes(input) {
  const source = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (source.byteLength < 4) {
    throw new Error("El archivo es demasiado pequeño para identificar una ROM N64.");
  }

  const bytes = source.slice();
  let byteOrder;

  if (startsWithBytes(bytes, MAGIC_Z64)) {
    byteOrder = "z64 (big-endian)";
  } else if (startsWithBytes(bytes, MAGIC_V64)) {
    byteOrder = "v64 (bytes intercambiados por pares)";
    for (let index = 0; index + 1 < bytes.length; index += 2) {
      const value = bytes[index];
      bytes[index] = bytes[index + 1];
      bytes[index + 1] = value;
    }
  } else if (startsWithBytes(bytes, MAGIC_N64)) {
    byteOrder = "n64 (little-endian)";
    for (let index = 0; index + 3 < bytes.length; index += 4) {
      const a = bytes[index];
      const b = bytes[index + 1];
      bytes[index] = bytes[index + 3];
      bytes[index + 1] = bytes[index + 2];
      bytes[index + 2] = b;
      bytes[index + 3] = a;
    }
  } else {
    throw new Error("No se reconoce el encabezado de una ROM N64 (.z64, .v64 o .n64).");
  }

  return { bytes, byteOrder };
}

export function inspectNormalizedRom(bytes, byteOrder = "z64 (big-endian)") {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 0x40) {
    throw new Error("La ROM no contiene una cabecera completa de 64 bytes.");
  }

  const country = String.fromCharCode(bytes[0x3e]);
  const regions = {
    0x44: "Estados Unidos",
    0x45: "Estados Unidos",
    0x4a: "Japón",
    0x50: "Europa",
    0x55: "Australia",
    0x58: "Europa",
    0x59: "Europa"
  };

  return {
    title: decodeText(bytes.subarray(0x20, 0x34)) || "Sin título",
    gameCode: decodeText(bytes.subarray(0x3b, 0x3e)) || "No disponible",
    countryCode: country,
    region: regions[bytes[0x3e]] || "Desconocida",
    revision: bytes[0x3f],
    crc1: readHex32(bytes, 0x10),
    crc2: readHex32(bytes, 0x14),
    size: bytes.byteLength,
    byteOrder
  };
}

export function inspectRom(input) {
  const normalized = normalizeRomBytes(input);
  return inspectNormalizedRom(normalized.bytes, normalized.byteOrder);
}

export function formatBytes(size) {
  if (!Number.isFinite(size) || size < 0) {
    throw new TypeError("El tamaño debe ser un número válido y no negativo.");
  }
  if (size < 1024) return size + " B";
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + " KiB";
  return (size / (1024 * 1024)).toFixed(2) + " MiB";
}
