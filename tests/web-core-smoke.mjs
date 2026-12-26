import assert from "node:assert/strict";

const { default: createModule } = await import("../dist/wasm/oot-web-core.js");
const core = await createModule();

core._oot_web_reset();
assert.equal(core._oot_web_get_x(), 0);
assert.equal(core._oot_web_get_y(), 0);
assert.equal(core._oot_web_get_z(), 0);
assert.equal(core._oot_web_is_grounded(), 1);

for (let frame = 0; frame < 60; frame++) {
  core._oot_web_step(0, -1, 0, 0, 1 / 60);
}
assert.ok(core._oot_web_get_z() < -2.5, "forward input moves the actor");
assert.equal(core._oot_web_is_grounded(), 1);

core._oot_web_reset();
core._oot_web_step(0, 0, 0, 1, 1 / 60);
assert.ok(core._oot_web_get_y() > 0, "jump leaves the floor");
for (let frame = 0; frame < 120; frame++) {
  core._oot_web_step(0, 0, 0, 0, 1 / 60);
}
assert.equal(core._oot_web_get_y(), 0, "gravity returns the actor to the floor");
assert.equal(core._oot_web_is_grounded(), 1);

core._oot_web_set_position(17.9, 0);
for (let frame = 0; frame < 60; frame++) {
  core._oot_web_step(1, 0, 0, 0, 1 / 60);
}
assert.ok(core._oot_web_get_x() <= 18, "world bounds clamp movement");

core._oot_web_step(0, -1, 0, 0, 0.5);
assert.ok(core._oot_web_get_z() < 0, "large frame deltas are safely capped");

core._oot_web_reset();
core._oot_web_set_world_mode(1);
core._oot_web_set_position3(72, 4.5, -91, 1.25);
assert.equal(core._oot_web_get_x(), 72);
assert.equal(core._oot_web_get_y(), 4.5);
assert.equal(core._oot_web_get_z(), -91);
assert.ok(Math.abs(core._oot_web_get_yaw() - 1.25) < 0.0001);
for (let frame = 0; frame < 120; frame++) {
  core._oot_web_step(0, 0, 1.25, 0, 1 / 60);
}
assert.equal(core._oot_web_get_y(), 4.5, "room spawn height is retained as the temporary floor");
assert.equal(core._oot_web_get_x(), 72, "room mode supports coordinates beyond the demo bounds");

console.log("Web runtime core: 6/6 groups passed.");
