import assert from "node:assert/strict";

const { default: createModule } = await import("../dist/wasm/oot-bridge.js");
const wasm = await createModule();

assert.equal(wasm._oot_mips_addiu(0x100, 0xfffc) >>> 0, 0xfc);
assert.equal(wasm._oot_mips_addiu(0xffffffff, 1) >>> 0, 0);
assert.equal(wasm._oot_mips_ori(0x12000000, 0x34ab) >>> 0, 0x120034ab);
assert.equal(wasm._oot_mips_lui(0x1234) >>> 0, 0x12340000);
assert.equal(wasm._oot_mips_sign_extend_16(0x8001), -32767);

console.log("WebAssembly smoke test: 5/5 checks passed.");
