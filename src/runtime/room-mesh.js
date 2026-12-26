const ROOM_SEGMENT = 3;
const MAX_ENTRIES = 128;
const MAX_DEPTH = 16;
const MAX_COMMANDS_PER_LIST = 50000;
const MAX_TOTAL_COMMANDS = 400000;
const MAX_TRIANGLES = 160000;
const VERTEX_BUFFER_SIZE = 32;
const LIGHTING_BIT = 0x00020000;

function assertBytes(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 16) {
    throw new TypeError("El segmento de habitación debe ser un Uint8Array válido.");
  }
}
function u16(bytes, offset) {
  return (bytes[offset] << 8) | bytes[offset + 1];
}
function s16(bytes, offset) {
  const value = u16(bytes, offset);
  return value & 0x8000 ? value - 0x10000 : value;
}
function u32(bytes, offset) {
  return (((bytes[offset] << 24) | (bytes[offset + 1] << 16) |
    (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0);
}
function s8(value) {
  return value > 127 ? value - 256 : value;
}
function requireRange(bytes, offset, length, label) {
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) ||
      offset < 0 || length < 0 || offset > bytes.length || length > bytes.length - offset) {
    throw new RangeError(label + " queda fuera del segmento de habitación.");
  }
}
function pointerOffset(address, bytes, label, allowUnsupported = false) {
  if (address === 0) return null;
  const segment = address >>> 24;
  if (segment !== 0 && segment !== ROOM_SEGMENT) {
    if (allowUnsupported) return null;
    throw new Error(label + " usa el segmento 0x" + segment.toString(16).padStart(2, "0") +
      "; esta etapa solo ha cargado el segmento 3 de la habitación.");
  }
  const offset = segment === 0 ? address : (address & 0x00FFFFFF);
  requireRange(bytes, offset, 1, label);
  return offset;
}

export function inspectRoomMeshHeader(roomBytes) {
  assertBytes(roomBytes);
  const type = roomBytes[0];
  const count = roomBytes[1];
  if (count > MAX_ENTRIES) {
    throw new RangeError("La habitación declara demasiadas entradas de malla.");
  }

  const lists = [];
  let entryCount = 0;
  let entriesOffset = null;

  if (type === 0 || type === 2) {
    if (count === 0) throw new Error("La habitación no tiene entradas de malla.");
    const entriesAddress = u32(roomBytes, 4);
    entriesOffset = pointerOffset(entriesAddress, roomBytes, "La lista de mallas");
    const stride = type === 0 ? 8 : 16;
    requireRange(roomBytes, entriesOffset, count * stride, "La lista de mallas");

    for (let i = 0; i < count; i++) {
      const offset = entriesOffset + i * stride;
      const opaque = u32(roomBytes, offset + (type === 0 ? 0 : 8));
      const translucent = u32(roomBytes, offset + (type === 0 ? 4 : 12));
      if (opaque) lists.push({ address: opaque, kind: "opaca", entry: i });
      if (translucent) lists.push({ address: translucent, kind: "translúcida", entry: i });
    }
    entryCount = count;
  } else if (type === 1) {
    const amountType = count;
    if (amountType !== 1 && amountType !== 2) {
      throw new Error("La variante de habitación con imagen no está reconocida.");
    }
    const entryAddress = u32(roomBytes, 4);
    entriesOffset = pointerOffset(entryAddress, roomBytes, "La entrada de imagen");
    requireRange(roomBytes, entriesOffset, 8, "La entrada de imagen");
    const opaque = u32(roomBytes, entriesOffset);
    const translucent = u32(roomBytes, entriesOffset + 4);
    if (opaque) lists.push({ address: opaque, kind: "opaca", entry: 0 });
    if (translucent) lists.push({ address: translucent, kind: "translúcida", entry: 0 });
    entryCount = 1;
  } else {
    throw new Error("Tipo de malla de habitación " + type + " no compatible todavía.");
  }

  if (lists.length === 0) {
    throw new Error("La cabecera de habitación no contiene display lists utilizables.");
  }
  return { type, entryCount, entriesOffset, lists };
}

function normalForTriangle(a, b, c) {
  const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
  const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
  let x = aby * acz - abz * acy;
  let y = abz * acx - abx * acz;
  let z = abx * acy - aby * acx;
  const length = Math.hypot(x, y, z);
  if (length > 0.00001) { x /= length; y /= length; z /= length; }
  else { x = 0; y = 1; z = 0; }
  return [x, y, z];
}

function vertexColor(bytes, offset, geometryMode) {
  const r = bytes[offset + 12];
  const g = bytes[offset + 13];
  const b = bytes[offset + 14];
  const a = bytes[offset + 15];
  if ((geometryMode & LIGHTING_BIT) !== 0) {
    let nx = s8(r) / 127;
    let ny = s8(g) / 127;
    let nz = s8(b) / 127;
    const length = Math.hypot(nx, ny, nz);
    if (length > 0.0001) {
      nx /= length; ny /= length; nz /= length;
      const diffuse = 0.35 + 0.65 * Math.max(0, nx * 0.42 + ny * 0.82 + nz * 0.28);
      return [0.68 * diffuse, 0.74 * diffuse, 0.64 * diffuse, 1];
    }
    return [0.58, 0.62, 0.55, 1];
  }
  if (r === 0 && g === 0 && b === 0) return [0.58, 0.62, 0.55, a / 255 || 1];
  return [r / 255, g / 255, b / 255, a / 255 || 1];
}

export function parseRoomDisplayLists(roomBytes, options = {}) {
  const header = inspectRoomMeshHeader(roomBytes);
  const positions = [];
  const normals = [];
  const colors = [];
  const vertexBuffer = new Array(VERTEX_BUFFER_SIZE).fill(null);
  const activeLists = new Set();
  const unsupportedSegments = new Set();
  const limits = {
    maxDepth: options.maxDepth ?? MAX_DEPTH,
    maxCommands: options.maxCommands ?? MAX_TOTAL_COMMANDS,
    maxTriangles: options.maxTriangles ?? MAX_TRIANGLES
  };
  let commands = 0;
  let displayLists = 0;
  let triangles = 0;
  let skippedTriangles = 0;
  let geometryMode = 0;
  let hitLimit = false;

  function addTriangle(aIndex, bIndex, cIndex) {
    if (triangles >= limits.maxTriangles) {
      hitLimit = true;
      return;
    }
    const a = vertexBuffer[aIndex];
    const b = vertexBuffer[bIndex];
    const c = vertexBuffer[cIndex];
    if (!a || !b || !c) {
      skippedTriangles++;
      return;
    }
    const normal = normalForTriangle(a.position, b.position, c.position);
    for (const vertex of [a, b, c]) {
      positions.push(vertex.position[0], vertex.position[1], vertex.position[2]);
      normals.push(normal[0], normal[1], normal[2]);
      colors.push(vertex.color[0], vertex.color[1], vertex.color[2], vertex.color[3]);
    }
    triangles++;
  }

  function readTriangle(w0, w1, opcode) {
    const a = ((w0 >>> 16) & 0xFF) >>> 1;
    const b = ((w0 >>> 8) & 0xFF) >>> 1;
    const c = (w0 & 0xFF) >>> 1;
    addTriangle(a, b, c);
    if (opcode === 0x06 || opcode === 0x07) {
      const d = ((w1 >>> 16) & 0xFF) >>> 1;
      const e = ((w1 >>> 8) & 0xFF) >>> 1;
      const f = (w1 & 0xFF) >>> 1;
      addTriangle(d, e, f);
    }
  }

  function walkDisplayList(address, depth) {
    if (depth > limits.maxDepth || hitLimit) return;
    const offset = pointerOffset(address, roomBytes, "Una display list", true);
    if (offset === null) {
      const segment = address >>> 24;
      if (address !== 0) unsupportedSegments.add(segment);
      return;
    }
    if (activeLists.has(offset)) return;
    activeLists.add(offset);
    displayLists++;

    for (let index = 0; index < MAX_COMMANDS_PER_LIST; index++) {
      if (commands >= limits.maxCommands || hitLimit) {
        hitLimit = true;
        break;
      }
      const commandOffset = offset + index * 8;
      if (commandOffset + 8 > roomBytes.length) break;
      commands++;
      const opcode = roomBytes[commandOffset];
      const w0 = u32(roomBytes, commandOffset);
      const w1 = u32(roomBytes, commandOffset + 4);

      if (opcode === 0xDF) break;
      if (opcode === 0x01) {
        const count = (w0 >>> 12) & 0xFF;
        const endIndex = (w0 & 0xFF) >>> 1;
        const startIndex = endIndex - count;
        const vertexOffset = pointerOffset(w1, roomBytes, "Un bloque de vértices", true);
        if (vertexOffset === null) {
          if (w1 !== 0) unsupportedSegments.add(w1 >>> 24);
          continue;
        }
        if (count < 1 || count > VERTEX_BUFFER_SIZE || startIndex < 0 ||
            startIndex + count > VERTEX_BUFFER_SIZE) continue;
        if (vertexOffset + count * 16 > roomBytes.length) continue;

        for (let i = 0; i < count; i++) {
          const source = vertexOffset + i * 16;
          vertexBuffer[startIndex + i] = {
            position: [s16(roomBytes, source), s16(roomBytes, source + 2), s16(roomBytes, source + 4)],
            color: vertexColor(roomBytes, source, geometryMode)
          };
        }
      } else if (opcode === 0x05 || opcode === 0x06 || opcode === 0x07) {
        readTriangle(w0, w1, opcode);
      } else if (opcode === 0xD9) {
        const clearMask = w0 & 0x00FFFFFF;
        geometryMode = ((geometryMode & ~clearMask) | w1) >>> 0;
      } else if (opcode === 0xDE) {
        const noPush = (w0 & 0x00010000) !== 0;
        walkDisplayList(w1, depth + 1);
        if (noPush) break;
      }
    }
    activeLists.delete(offset);
  }

  for (const list of header.lists) {
    walkDisplayList(list.address, 0);
    if (hitLimit) break;
  }
  if (triangles === 0) {
    throw new Error("No se pudo convertir geometría de esta habitación. Puede usar segmentos externos o comandos aún no implementados.");
  }

  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) {
    for (let axis = 0; axis < 3; axis++) {
      min[axis] = Math.min(min[axis], positions[i + axis]);
      max[axis] = Math.max(max[axis], positions[i + axis]);
    }
  }

  return {
    shapeType: header.type,
    entryCount: header.entryCount,
    displayLists,
    commandCount: commands,
    triangleCount: triangles,
    skippedTriangles,
    hitLimit,
    unsupportedSegments: [...unsupportedSegments].sort((a, b) => a - b),
    bounds: { min, max },
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(colors)
  };
}
