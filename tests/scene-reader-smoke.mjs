import assert from "node:assert/strict";
const { default: createModule } = await import("../dist/wasm/oot-scene-reader.js");
const core = await createModule();

function u16(b, o, v) { b[o] = (v >>> 8) & 255; b[o + 1] = v & 255; }
function u32(b, o, v) {
  b[o] = (v >>> 24) & 255; b[o + 1] = (v >>> 16) & 255;
  b[o + 2] = (v >>> 8) & 255; b[o + 3] = v & 255;
}
function command(b, o, id, count, data) {
  b[o] = id; b[o + 1] = count; u16(b, o + 2, 0); u32(b, o + 4, data);
}
function actor(b, o, v) { v.forEach(function (x, i) { u16(b, o + i * 2, x); }); }
function makeScene() {
  const b = new Uint8Array(0xC0);
  command(b, 0x00, 0x00, 1, 0x02000040);
  command(b, 0x08, 0x01, 2, 0x02000050);
  command(b, 0x10, 0x04, 3, 0x02000080);
  command(b, 0x18, 0x06, 0, 0x020000A0);
  command(b, 0x20, 0x03, 0, 0x020000B0);
  command(b, 0x28, 0x0A, 0, 0x020000B1);
  command(b, 0x30, 0x14, 0, 0);
  actor(b, 0x40, [0, 10, 20, 30, 1, 2, 3, 0x42]);
  actor(b, 0x50, [0xA, 100, 200, -250, 0, 0x4000, 0, 0x1234]);
  actor(b, 0x60, [0xB, -10, 0, 80, 0, 0x8000, 0, 0xFFFF]);
  u32(b, 0x80, 0x1000); u32(b, 0x84, 0x1100);
  u32(b, 0x88, 0x2000); u32(b, 0x8C, 0x2100);
  u32(b, 0x90, 0x3000); u32(b, 0x94, 0x3100);
  b[0xB1] = 2;
  return b;
}
function load(data) {
  const ptr = core._malloc(data.length);
  assert.ok(ptr);
  try { core.HEAPU8.set(data, ptr); return core._oot_scene_load(ptr, data.length); }
  finally { core._free(ptr); }
}
function yaz0(raw) {
  const out = new Uint8Array(16 + Math.ceil(raw.length / 8) * 9);
  out.set([0x59, 0x61, 0x7A, 0x30], 0); u32(out, 4, raw.length);
  let si = 0, di = 16;
  while (si < raw.length) {
    out[di++] = 0xFF;
    const end = Math.min(si + 8, raw.length);
    out.set(raw.subarray(si, end), di); di += end - si; si = end;
  }
  return out.subarray(0, di);
}
function mio0(raw) {
  const controlSize = Math.ceil(raw.length / 8);
  const rawStart = 16 + controlSize;
  const out = new Uint8Array(rawStart + raw.length);
  out.set([0x4D, 0x49, 0x4F, 0x30], 0);
  u32(out, 4, raw.length); u32(out, 8, rawStart); u32(out, 12, rawStart);
  out.fill(0xFF, 16, rawStart); out.set(raw, rawStart);
  return out;
}

const raw = makeScene();
assert.equal(load(raw), 1);
assert.equal(core._oot_scene_get_command_count(), 7);
assert.equal(core._oot_scene_get_command_id(6), 0x14);
assert.equal(core._oot_scene_get_player_entry_count(), 1);
assert.equal(core._oot_scene_get_actor_count(), 3);
assert.equal(core._oot_scene_actor_is_player(0), 1);
assert.equal(core._oot_scene_get_actor_id(1), 0xA);
assert.equal(core._oot_scene_get_actor_x(1), 100);
assert.equal(core._oot_scene_get_actor_z(1), -250);
assert.equal(core._oot_scene_get_actor_params(1), 0x1234);
assert.equal(core._oot_scene_get_room_count(), 3);
assert.equal(core._oot_scene_get_room_start(1) >>> 0, 0x2000);
assert.equal(core._oot_scene_get_room_end(1) >>> 0, 0x2100);
assert.equal(core._oot_scene_has_spawn_list(), 1);
assert.equal(core._oot_scene_get_spawn_pointer() >>> 0, 0x020000A0);
assert.equal(core._oot_scene_has_collision(), 1);
assert.equal(core._oot_scene_get_room_shape(), 2);

assert.equal(load(yaz0(raw)), 1);
assert.equal(core._oot_scene_is_compressed(), 1);
assert.equal(core._oot_scene_get_actor_count(), 3);
assert.equal(load(mio0(raw)), 1);
assert.equal(core._oot_scene_is_compressed(), 2);
assert.equal(core._oot_scene_get_room_count(), 3);

assert.equal(load(raw.subarray(0, 0x30)), -3);
const badPointer = raw.slice(); u32(badPointer, 0x0C, 0x0200FFFF);
assert.equal(load(badPointer), -4);
const badCommand = raw.slice(); badCommand[0x30] = 0x1A;
assert.equal(load(badCommand), -7);
assert.equal(load(yaz0(raw).subarray(0, 17)), -8);
console.log("Scene reader WASM: raw, Yaz0, MIO0 and range checks passed.");