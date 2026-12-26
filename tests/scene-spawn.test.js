import assert from "node:assert/strict";
import { readScenePlayerEntry } from "../src/rom/dma-extractor.js";

function setU16(bytes, offset, value) {
  const n = value & 0xFFFF;
  bytes[offset] = (n >>> 8) & 0xFF;
  bytes[offset + 1] = n & 0xFF;
}
function setU32(bytes, offset, value) {
  bytes[offset] = (value >>> 24) & 0xFF;
  bytes[offset + 1] = (value >>> 16) & 0xFF;
  bytes[offset + 2] = (value >>> 8) & 0xFF;
  bytes[offset + 3] = value & 0xFF;
}

const scene = new Uint8Array(64);
scene[0] = 0x00; // PLAYER_ENTRY_LIST
scene[1] = 1;
setU32(scene, 4, 0x02000020);
setU16(scene, 0x20, 0x0001);
setU16(scene, 0x22, 120);
setU16(scene, 0x24, -45);
setU16(scene, 0x26, 900);
setU16(scene, 0x28, 0);
setU16(scene, 0x2A, 0x4000);
setU16(scene, 0x2C, 0);
setU16(scene, 0x2E, 0x1234);
const spawn = readScenePlayerEntry(scene);
assert.deepEqual(spawn, { id: 1, x: 120, y: -45, z: 900, yaw: 0x4000, params: 0x1234 });

const noSpawn = new Uint8Array(16);
noSpawn[0] = 0x14;
assert.equal(readScenePlayerEntry(noSpawn), null);

const badPointer = scene.slice();
setU32(badPointer, 4, 0x020000F8);
assert.equal(readScenePlayerEntry(badPointer), null);

console.log("Scene player entry: 3/3 groups passed.");
