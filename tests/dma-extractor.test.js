import test from "node:test";
import assert from "node:assert/strict";
import {
  parseDmaTable, extractDmaEntry, decompressYaz0, decompressMio0,
  scanDmaScenes, extractRoomFromScene, isSupportedOotUs11
} from "../src/rom/dma-extractor.js";

function putU16(bytes, offset, value) {
  bytes[offset] = (value >>> 8) & 255;
  bytes[offset + 1] = value & 255;
}
function putU32(bytes, offset, value) {
  bytes[offset] = (value >>> 24) & 255;
  bytes[offset + 1] = (value >>> 16) & 255;
  bytes[offset + 2] = (value >>> 8) & 255;
  bytes[offset + 3] = value & 255;
}
function putCommand(bytes, offset, id, count, data) {
  bytes[offset] = id;
  bytes[offset + 1] = count;
  putU16(bytes, offset + 2, 0);
  putU32(bytes, offset + 4, data);
}
function makeScene() {
  const bytes = new Uint8Array(0xC0);
  putCommand(bytes, 0x00, 0x00, 1, 0x02000060);
  putCommand(bytes, 0x08, 0x03, 0, 0x020000B0);
  putCommand(bytes, 0x10, 0x04, 1, 0x02000080);
  putCommand(bytes, 0x18, 0x0A, 0, 0x020000B1);
  putCommand(bytes, 0x20, 0x14, 0, 0);
  putU32(bytes, 0x80, 0x2000);
  putU32(bytes, 0x84, 0x2040);
  bytes[0xB1] = 0;
  return bytes;
}
function makeYaz0(raw) {
  const result = new Uint8Array(16 + Math.ceil(raw.length / 8) * 9);
  result.set([0x59, 0x61, 0x7A, 0x30], 0);
  putU32(result, 4, raw.length);
  let src = 0;
  let dst = 16;
  while (src < raw.length) {
    result[dst++] = 0xFF;
    const end = Math.min(src + 8, raw.length);
    result.set(raw.subarray(src, end), dst);
    dst += end - src;
    src = end;
  }
  return result.subarray(0, dst);
}
function makeMio0(raw) {
  const controlSize = Math.ceil(raw.length / 8);
  const rawStart = 16 + controlSize;
  const result = new Uint8Array(rawStart + raw.length);
  result.set([0x4D, 0x49, 0x4F, 0x30], 0);
  putU32(result, 4, raw.length);
  putU32(result, 8, rawStart);
  putU32(result, 12, rawStart);
  result.fill(0xFF, 16, rawStart);
  result.set(raw, rawStart);
  return result;
}
function putDmaEntry(bytes, tableOffset, index, vromStart, vromEnd, romStart, romEnd) {
  const offset = tableOffset + index * 16;
  putU32(bytes, offset, vromStart);
  putU32(bytes, offset + 4, vromEnd);
  putU32(bytes, offset + 8, romStart);
  putU32(bytes, offset + 12, romEnd);
}

test("reconoce la revisión NTSC-U 1.1 para la que existe el offset de tabla", () => {
  assert.equal(isSupportedOotUs11({
    gameCode: "NZL", countryCode: "E", revision: 1, size: 0x2000000
  }), true);
  assert.equal(isSupportedOotUs11({
    gameCode: "NZL", countryCode: "E", revision: 0, size: 0x2000000
  }), false);
  assert.equal(isSupportedOotUs11({
    gameCode: "NZL", countryCode: "P", revision: 1, size: 0x2000000
  }), false);
});

test("lee entradas DMA sin comprimir y se detiene en el terminador", () => {
  const bytes = new Uint8Array(0x500);
  const table = 0x40;
  putDmaEntry(bytes, table, 0, 0x1000, 0x1040, 0x200, 0);
  putDmaEntry(bytes, table, 1, 0x2000, 0x2040, 0x300, 0);
  const entries = parseDmaTable(bytes, { tableOffset: table });
  assert.equal(entries.length, 2);
  assert.equal(entries[0].storedSize, 0x40);
  assert.equal(entries[0].isCompressedBySize, false);
});

test("descomprime Yaz0 y MIO0 en formato literal", () => {
  const original = new TextEncoder().encode("Ocarina Web scene extraction");
  assert.deepEqual(decompressYaz0(makeYaz0(original)), original);
  assert.deepEqual(decompressMio0(makeMio0(original)), original);
});

test("extrae una escena Yaz0 desde una entrada DMA", () => {
  const scene = makeScene();
  const packed = makeYaz0(scene);
  const rom = new Uint8Array(0x800);
  rom.set(packed, 0x200);
  const entry = {
    romStart: 0x200, storedSize: packed.length,
    vromSize: scene.length, isCompressedBySize: true
  };
  const extracted = extractDmaEntry(rom, entry);
  assert.equal(extracted.compression, "Yaz0");
  assert.deepEqual(extracted.bytes, scene);
});

test("encuentra escenas probables y enlaza habitaciones por rango VROM", async () => {
  const scene = makeScene();
  const rom = new Uint8Array(0x900);
  const packedScene = makeYaz0(scene);
  rom.set(packedScene, 0x200);
  rom.fill(0xA5, 0x600, 0x640);
  const entries = [
    {
      index: 4, vromStart: 0x1000, vromEnd: 0x10C0, vromSize: scene.length,
      romStart: 0x200, romEnd: 0x200 + packedScene.length,
      storedSize: packedScene.length, isCompressedBySize: true
    },
    {
      index: 5, vromStart: 0x2000, vromEnd: 0x2040, vromSize: 0x40,
      romStart: 0x600, romEnd: 0, storedSize: 0x40, isCompressedBySize: false
    }
  ];
  const result = await scanDmaScenes(rom, entries);
  assert.equal(result.scenes.length, 1);
  assert.equal(result.scenes[0].entry.index, 4);
  assert.equal(result.scenes[0].rooms[0].dmaIndex, 5);
  const room = extractRoomFromScene(rom, result.scenes[0].rooms[0]);
  assert.equal(room.length, 0x40);
  assert.ok(room.every(value => value === 0xA5));
});

test("rechaza punteros DMA ROM fuera de rango", () => {
  const bytes = new Uint8Array(0x100);
  putDmaEntry(bytes, 0x20, 0, 0x1000, 0x1100, 0xF0, 0);
  assert.throws(() => parseDmaTable(bytes, { tableOffset: 0x20 }), /fuera del archivo ROM/);
});

test("rechaza rangos VROM invertidos", () => {
  const bytes = new Uint8Array(0x100);
  putDmaEntry(bytes, 0x20, 0, 0x1100, 0x1000, 0x40, 0);
  assert.throws(() => parseDmaTable(bytes, { tableOffset: 0x20 }), /rango VROM inválido/);
});
