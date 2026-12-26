import test from "node:test";
import assert from "node:assert/strict";
import { inspectRom, normalizeRomBytes, formatBytes } from "../src/rom/rom-loader.js";

function makeHeader() {
  const bytes = new Uint8Array(0x40);
  bytes.set([0x80, 0x37, 0x12, 0x40], 0);
  bytes.set([0x12, 0x34, 0x56, 0x78], 0x10);
  bytes.set([0x9a, 0xbc, 0xde, 0xf0], 0x14);
  bytes.set(new TextEncoder().encode("TEST ROM"), 0x20);
  bytes.set(new TextEncoder().encode("NZL"), 0x3b);
  bytes[0x3e] = 0x45;
  bytes[0x3f] = 1;
  return bytes;
}

test("inspecciona los campos principales de una cabecera z64", () => {
  const rom = inspectRom(makeHeader());
  assert.equal(rom.title, "TEST ROM");
  assert.equal(rom.gameCode, "NZL");
  assert.equal(rom.region, "Estados Unidos");
  assert.equal(rom.revision, 1);
  assert.equal(rom.crc1, "0x12345678");
  assert.equal(rom.crc2, "0x9ABCDEF0");
  assert.equal(rom.size, 0x40);
});

test("normaliza el orden de bytes v64", () => {
  const original = makeHeader();
  const swapped = original.slice();
  for (let index = 0; index + 1 < swapped.length; index += 2) {
    const value = swapped[index];
    swapped[index] = swapped[index + 1];
    swapped[index + 1] = value;
  }
  const result = normalizeRomBytes(swapped);
  assert.equal(result.byteOrder, "v64 (bytes intercambiados por pares)");
  assert.deepEqual(result.bytes, original);
});

test("normaliza el orden de bytes n64", () => {
  const original = makeHeader();
  const reversed = original.slice();
  for (let index = 0; index + 3 < reversed.length; index += 4) {
    const a = reversed[index];
    const b = reversed[index + 1];
    reversed[index] = reversed[index + 3];
    reversed[index + 1] = reversed[index + 2];
    reversed[index + 2] = b;
    reversed[index + 3] = a;
  }
  const result = normalizeRomBytes(reversed);
  assert.equal(result.byteOrder, "n64 (little-endian)");
  assert.deepEqual(result.bytes, original);
});

test("rechaza archivos que no tienen magia N64", () => {
  assert.throws(() => normalizeRomBytes(new Uint8Array([0, 1, 2, 3])), /No se reconoce/);
});

test("rechaza una cabecera incompleta", () => {
  assert.throws(() => inspectRom(new Uint8Array([0x80, 0x37, 0x12, 0x40])), /64 bytes/);
});

test("formatea tamaños y rechaza valores inválidos", () => {
  assert.equal(formatBytes(512), "512 B");
  assert.equal(formatBytes(2048), "2.0 KiB");
  assert.equal(formatBytes(1048576), "1.00 MiB");
  assert.throws(() => formatBytes(-1), /número válido/);
});
