import assert from "node:assert/strict";
import { inspectRoomMeshHeader, parseRoomDisplayLists } from "../src/runtime/room-mesh.js";

function setU32(bytes, offset, value) {
  bytes[offset] = (value >>> 24) & 0xFF;
  bytes[offset + 1] = (value >>> 16) & 0xFF;
  bytes[offset + 2] = (value >>> 8) & 0xFF;
  bytes[offset + 3] = value & 0xFF;
}
function setS16(bytes, offset, value) {
  const v = value & 0xFFFF;
  bytes[offset] = (v >>> 8) & 0xFF;
  bytes[offset + 1] = v & 0xFF;
}
function createRoom() {
  const bytes = new Uint8Array(160);
  bytes[0] = 0; // RoomShapeNormal
  bytes[1] = 1;
  setU32(bytes, 4, 0x03000010);
  setU32(bytes, 0x10, 0x03000030);
  setU32(bytes, 0x14, 0);

  setU32(bytes, 0x30, 0x01004008); // Load 4 vertices at vertex-buffer index 0
  setU32(bytes, 0x34, 0x03000070);
  setU32(bytes, 0x38, 0x05000204); // TRI1: 0, 1, 2
  setU32(bytes, 0x3C, 0);
  setU32(bytes, 0x40, 0xDF000000); // ENDDL
  setU32(bytes, 0x44, 0);

  const vertices = [
    [-100, 0, 0, [220, 80, 60, 255]],
    [100, 0, 0, [80, 220, 90, 255]],
    [0, 140, 0, [70, 100, 230, 255]],
    [0, 0, 100, [255, 255, 255, 255]]
  ];
  for (let i = 0; i < vertices.length; i++) {
    const offset = 0x70 + i * 16;
    const v = vertices[i];
    setS16(bytes, offset, v[0]);
    setS16(bytes, offset + 2, v[1]);
    setS16(bytes, offset + 4, v[2]);
    bytes.set(v[3], offset + 12);
  }
  return bytes;
}

const room = createRoom();
const header = inspectRoomMeshHeader(room);
assert.equal(header.type, 0);
assert.equal(header.entryCount, 1);
assert.equal(header.lists.length, 1);
assert.equal(header.lists[0].address, 0x03000030);

const mesh = parseRoomDisplayLists(room);
assert.equal(mesh.triangleCount, 1);
assert.equal(mesh.displayLists, 1);
assert.equal(mesh.positions.length, 9);
assert.equal(mesh.normals.length, 9);
assert.equal(mesh.colors.length, 12);
assert.deepEqual(mesh.bounds.min, [-100, 0, 0]);
assert.deepEqual(mesh.bounds.max, [100, 140, 0]);

const malformed = createRoom();
setU32(malformed, 4, 0x0300FFF0);
assert.throws(() => inspectRoomMeshHeader(malformed), /fuera del segmento/);

const external = createRoom();
setU32(external, 0x34, 0x08000070);
assert.throws(() => parseRoomDisplayLists(external), /No se pudo convertir geometría/);

console.log("Room mesh parser: 3/3 groups passed.");
