import { normalizeRomBytes, inspectNormalizedRom } from "./rom-loader.js";

export const OOT_US_11_DMA_TABLE_OFFSET = 0x7430;
export const OOT_US_11_GAME_CODE = "NZL";
export const OOT_US_11_COUNTRY_CODE = "E";
export const OOT_US_11_REVISION = 1;
export const MAX_DMA_ENTRIES = 4096;
export const MAX_SCENE_SCAN_BYTES = 8 * 1024 * 1024;

function u32(bytes, offset) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(offset, false);
}
function u16(bytes, offset) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint16(offset, false);
}
function hasMagic(bytes, magic) {
  return bytes.length >= 4 &&
    bytes[0] === magic.charCodeAt(0) &&
    bytes[1] === magic.charCodeAt(1) &&
    bytes[2] === magic.charCodeAt(2) &&
    bytes[3] === magic.charCodeAt(3);
}
function assertBytes(value) {
  if (!(value instanceof Uint8Array)) {
    throw new TypeError("Se esperaba un arreglo de bytes Uint8Array.");
  }
}

export function isSupportedOotUs11(romInfo) {
  return Boolean(romInfo &&
    romInfo.gameCode === OOT_US_11_GAME_CODE &&
    romInfo.countryCode === OOT_US_11_COUNTRY_CODE &&
    romInfo.revision === OOT_US_11_REVISION &&
    romInfo.size >= 16 * 1024 * 1024);
}

export function inspectSupportedOotRom(input) {
  const normalized = normalizeRomBytes(input);
  const info = inspectNormalizedRom(normalized.bytes, normalized.byteOrder);
  if (!isSupportedOotUs11(info)) {
    throw new Error(
      "Esta etapa usa la tabla DMA de Ocarina of Time NTSC-U 1.1 (NZL-E, revisión 1). " +
      "La cabecera de este archivo no coincide; no se aplicará el offset 0x7430."
    );
  }
  if (normalized.bytes.length < OOT_US_11_DMA_TABLE_OFFSET + 16) {
    throw new Error("La ROM termina antes de la tabla DMA NTSC-U 1.1.");
  }
  return { bytes: normalized.bytes, byteOrder: normalized.byteOrder, info };
}

export function parseDmaTable(input, options = {}) {
  assertBytes(input);
  const tableOffset = options.tableOffset ?? OOT_US_11_DMA_TABLE_OFFSET;
  const maxEntries = options.maxEntries ?? MAX_DMA_ENTRIES;
  if (!Number.isSafeInteger(tableOffset) || tableOffset < 0 ||
      tableOffset + 16 > input.length) {
    throw new RangeError("El offset de la tabla DMA queda fuera del archivo.");
  }
  if (!Number.isSafeInteger(maxEntries) || maxEntries < 1 || maxEntries > MAX_DMA_ENTRIES) {
    throw new RangeError("El límite de entradas DMA no es válido.");
  }

  const entries = [];
  let foundTerminator = false;
  for (let index = 0; index < maxEntries; index++) {
    const offset = tableOffset + index * 16;
    if (offset + 16 > input.length) break;

    const vromStart = u32(input, offset);
    const vromEnd = u32(input, offset + 4);
    const romStart = u32(input, offset + 8);
    const romEnd = u32(input, offset + 12);

    if (vromStart === 0 && vromEnd === 0 && romStart === 0 && romEnd === 0) {
      foundTerminator = true;
      break;
    }
    if (vromEnd <= vromStart) {
      throw new Error("La entrada DMA " + index + " tiene un rango VROM inválido.");
    }

    const vromSize = vromEnd - vromStart;
    const storedEnd = romEnd === 0 ? romStart + vromSize : romEnd;
    if (romEnd !== 0 && romEnd <= romStart) {
      throw new Error("La entrada DMA " + index + " tiene un rango ROM inválido.");
    }
    if (storedEnd > input.length || romStart > input.length) {
      throw new Error("La entrada DMA " + index + " apunta fuera del archivo ROM.");
    }

    const storedSize = storedEnd - romStart;
    if (storedSize <= 0) {
      throw new Error("La entrada DMA " + index + " está vacía.");
    }

    entries.push({
      index,
      tableOffset: offset,
      vromStart,
      vromEnd,
      vromSize,
      romStart,
      romEnd,
      storedSize,
      isCompressedBySize: storedSize < vromSize
    });
  }

  if (!foundTerminator) {
    throw new Error("No se encontró el final de la tabla DMA dentro del límite seguro.");
  }
  if (entries.length === 0) {
    throw new Error("La tabla DMA no contiene entradas utilizables.");
  }
  return entries;
}

export function decompressYaz0(input, maximumOutput = 32 * 1024 * 1024) {
  assertBytes(input);
  if (!hasMagic(input, "Yaz0") || input.length < 16) {
    throw new Error("Cabecera Yaz0 incompleta o no reconocida.");
  }
  const outputSize = u32(input, 4);
  if (outputSize === 0 || outputSize > maximumOutput) {
    throw new Error("El tamaño descomprimido Yaz0 supera el límite permitido.");
  }
  const output = new Uint8Array(outputSize);
  let src = 16;
  let dst = 0;
  let code = 0;
  let bits = 0;

  while (dst < outputSize) {
    if (bits === 0) {
      if (src >= input.length) throw new Error("Bloque Yaz0 truncado en el mapa de bits.");
      code = input[src++];
      bits = 8;
    }
    if ((code & 0x80) !== 0) {
      if (src >= input.length) throw new Error("Bloque Yaz0 truncado en datos literales.");
      output[dst++] = input[src++];
    } else {
      if (src + 2 > input.length) throw new Error("Bloque Yaz0 truncado en referencia.");
      const a = input[src++];
      const b = input[src++];
      const distance = (((a & 0x0F) << 8) | b) + 1;
      let length = a >>> 4;
      if (length === 0) {
        if (src >= input.length) throw new Error("Bloque Yaz0 truncado en longitud extendida.");
        length = input[src++] + 0x12;
      } else {
        length += 2;
      }
      if (distance > dst) throw new Error("Referencia Yaz0 fuera de los datos ya descomprimidos.");
      for (let i = 0; i < length && dst < outputSize; i++) {
        output[dst] = output[dst - distance];
        dst++;
      }
    }
    code = (code << 1) & 0xFF;
    bits--;
  }
  return output;
}

export function decompressMio0(input, maximumOutput = 32 * 1024 * 1024) {
  assertBytes(input);
  if (!hasMagic(input, "MIO0") || input.length < 16) {
    throw new Error("Cabecera MIO0 incompleta o no reconocida.");
  }
  const outputSize = u32(input, 4);
  const compStart = u32(input, 8);
  const rawStart = u32(input, 12);
  if (outputSize === 0 || outputSize > maximumOutput) {
    throw new Error("El tamaño descomprimido MIO0 supera el límite permitido.");
  }
  if (compStart < 16 || rawStart < 16 ||
      compStart > input.length || rawStart > input.length) {
    throw new Error("Los offsets internos MIO0 quedan fuera del archivo.");
  }

  const output = new Uint8Array(outputSize);
  let control = 16;
  let comp = compStart;
  let raw = rawStart;
  let dst = 0;
  let mask = 0;
  let bits = 0;

  while (dst < outputSize) {
    if (bits === 0) {
      if (control >= input.length) throw new Error("Bloque MIO0 truncado en el mapa de bits.");
      mask = input[control++];
      bits = 8;
    }
    if ((mask & 0x80) !== 0) {
      if (raw >= input.length) throw new Error("Bloque MIO0 truncado en datos literales.");
      output[dst++] = input[raw++];
    } else {
      if (comp + 2 > input.length) throw new Error("Bloque MIO0 truncado en referencia.");
      const a = input[comp++];
      const b = input[comp++];
      const length = (a >>> 4) + 3;
      const distance = (((a & 0x0F) << 8) | b) + 1;
      if (distance > dst) throw new Error("Referencia MIO0 fuera de los datos ya descomprimidos.");
      for (let i = 0; i < length && dst < outputSize; i++) {
        output[dst] = output[dst - distance];
        dst++;
      }
    }
    mask = (mask << 1) & 0xFF;
    bits--;
  }
  return output;
}

export function extractDmaEntry(romBytes, entry) {
  assertBytes(romBytes);
  if (!entry || !Number.isSafeInteger(entry.romStart) ||
      !Number.isSafeInteger(entry.storedSize) ||
      entry.romStart < 0 || entry.storedSize <= 0 ||
      entry.romStart + entry.storedSize > romBytes.length) {
    throw new RangeError("La entrada DMA no tiene un rango ROM válido.");
  }
  const stored = romBytes.subarray(entry.romStart, entry.romStart + entry.storedSize);
  let bytes;
  let compression = "sin comprimir";
  if (hasMagic(stored, "Yaz0")) {
    bytes = decompressYaz0(stored, entry.vromSize);
    compression = "Yaz0";
  } else if (hasMagic(stored, "MIO0")) {
    bytes = decompressMio0(stored, entry.vromSize);
    compression = "MIO0";
  } else {
    if (entry.isCompressedBySize) {
      throw new Error("La entrada está comprimida, pero no comienza con Yaz0 ni MIO0.");
    }
    bytes = stored.slice();
  }
  if (bytes.length !== entry.vromSize) {
    throw new Error("El tamaño extraído no coincide con el rango VROM de la entrada.");
  }
  return { bytes, compression };
}

function parseSceneCommands(sceneBytes) {
  assertBytes(sceneBytes);
  if (sceneBytes.length < 8) return null;
  const commands = [];
  const flags = { playerEntries: false, actorList: false, collision: false, roomList: false, roomShape: false };
  let rooms = [];
  let ended = false;

  for (let offset = 0; offset + 8 <= sceneBytes.length && commands.length < 128; offset += 8) {
    const id = sceneBytes[offset];
    const count = sceneBytes[offset + 1];
    const reserved = u16(sceneBytes, offset + 2);
    const data = u32(sceneBytes, offset + 4);
    if (reserved !== 0 || (id > 0x19 && id !== 0x14)) return null;

    commands.push({ id, count, data });
    if (id === 0x14) {
      if (count !== 0 || data !== 0) return null;
      ended = true;
      break;
    }
    if (id === 0x00) flags.playerEntries = true;
    if (id === 0x01) flags.actorList = true;
    if (id === 0x03) flags.collision = true;
    if (id === 0x04) {
      flags.roomList = true;
      if (count > 0) {
        const segment = data >>> 24;
        const roomOffset = data & 0x00FFFFFF;
        if (segment !== 0 && segment !== 2) return null;
        const byteLength = count * 8;
        if (roomOffset > sceneBytes.length || byteLength > sceneBytes.length - roomOffset) return null;
        rooms = [];
        for (let i = 0; i < count; i++) {
          const offsetInList = roomOffset + i * 8;
          const vromStart = u32(sceneBytes, offsetInList);
          const vromEnd = u32(sceneBytes, offsetInList + 4);
          if (vromEnd <= vromStart) return null;
          rooms.push({ index: i, vromStart, vromEnd });
        }
      }
    }
    if (id === 0x0A) flags.roomShape = true;
  }

  const structuralScore = [
    flags.playerEntries || flags.actorList,
    flags.collision,
    flags.roomList && rooms.length > 0,
    flags.roomShape
  ].filter(Boolean).length;
  if (!ended || !flags.roomList || rooms.length === 0 || structuralScore < 3) return null;
  return { commands, rooms, flags, structuralScore };
}

function findDmaEntryForRange(entries, start, end) {
  const exact = entries.find(entry => entry.vromStart === start && entry.vromEnd === end);
  if (exact) return { entry: exact, offset: 0, exact: true };
  const containing = entries.find(entry => entry.vromStart <= start && entry.vromEnd >= end);
  if (containing) {
    return { entry: containing, offset: start - containing.vromStart, exact: false };
  }
  return null;
}

export async function scanDmaScenes(romBytes, entries, options = {}) {
  assertBytes(romBytes);
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new TypeError("No se recibió una tabla DMA válida.");
  }
  const maxEntries = options.maxEntries ?? entries.length;
  const maxSegmentBytes = options.maxSegmentBytes ?? MAX_SCENE_SCAN_BYTES;
  const onProgress = typeof options.onProgress === "function" ? options.onProgress : () => {};
  const scenes = [];
  const skipped = [];
  const total = Math.min(entries.length, maxEntries);
  let scanned = 0;

  for (let i = 0; i < total; i++) {
    const entry = entries[i];
    scanned++;
    if (entry.vromSize < 0x40 || entry.vromSize > maxSegmentBytes) {
      if (entry.vromSize > maxSegmentBytes) skipped.push(entry.index);
      if (i % 16 === 15) {
        onProgress(scanned, total, scenes.length);
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      continue;
    }

    try {
      const extracted = extractDmaEntry(romBytes, entry);
      const parsed = parseSceneCommands(extracted.bytes);
      if (parsed) {
        const rooms = parsed.rooms.map(room => {
          const match = findDmaEntryForRange(entries, room.vromStart, room.vromEnd);
          return {
            ...room,
            dmaIndex: match ? match.entry.index : null,
            dmaEntry: match ? match.entry : null,
            exactDmaMatch: match ? match.exact : false,
            offsetInDma: match ? match.offset : null
          };
        });
        scenes.push({
          entry,
          compression: extracted.compression,
          commandCount: parsed.commands.length,
          structuralScore: parsed.structuralScore,
          flags: parsed.flags,
          rooms
        });
      }
    } catch {
      // Not every DMA entry is a standalone scene. Invalid or unsupported
      // compression candidates are ignored while scanning the table.
    }

    if (i % 16 === 15) {
      onProgress(scanned, total, scenes.length);
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  }
  onProgress(scanned, total, scenes.length);
  return {
    scenes,
    scannedEntries: scanned,
    totalEntries: entries.length,
    skippedLargeEntries: skipped.length,
    scanWasLimited: scanned < entries.length
  };
}

export function extractRoomFromScene(romBytes, room) {
  if (!room || !room.dmaEntry) {
    throw new Error("No se encontró una entrada DMA para esta habitación.");
  }
  const extracted = extractDmaEntry(romBytes, room.dmaEntry);
  const start = room.offsetInDma ?? 0;
  const length = room.vromEnd - room.vromStart;
  if (start < 0 || length <= 0 || start + length > extracted.bytes.length) {
    throw new RangeError("La habitación queda fuera del segmento DMA extraído.");
  }
  return extracted.bytes.slice(start, start + length);
}


export function readScenePlayerEntry(sceneBytes) {
  assertBytes(sceneBytes);
  for (let commandOffset = 0;
       commandOffset + 8 <= sceneBytes.length && commandOffset < 128 * 8;
       commandOffset += 8) {
    const id = sceneBytes[commandOffset];
    const count = sceneBytes[commandOffset + 1];
    const data = u32(sceneBytes, commandOffset + 4);
    if (id === 0x14) return null;
    if (id !== 0x00 || count === 0) continue;

    if (data === 0) return null;
    const segment = data >>> 24;
    if (segment !== 0 && segment !== 2) return null;
    const offset = segment === 0 ? data : data & 0x00FFFFFF;
    const length = count * 16;
    if (offset < 0 || offset > sceneBytes.length || length > sceneBytes.length - offset) {
      return null;
    }
    return {
      id: u16(sceneBytes, offset),
      x: (u16(sceneBytes, offset + 2) << 16) >> 16,
      y: (u16(sceneBytes, offset + 4) << 16) >> 16,
      z: (u16(sceneBytes, offset + 6) << 16) >> 16,
      yaw: (u16(sceneBytes, offset + 10) << 16) >> 16,
      params: u16(sceneBytes, offset + 14)
    };
  }
  return null;
}
