import test from "node:test";
import assert from "node:assert/strict";
import { addiu32, ori32, lui32, signExtend16 } from "../src/runtime/mips-reference.js";

test("ADDIU sign-extends the immediate and wraps to 32 bits", () => {
  assert.equal(addiu32(0x100, 0xfffc), 0xfc);
  assert.equal(addiu32(0xffffffff, 1), 0);
});

test("ORI zero-extends its immediate", () => {
  assert.equal(ori32(0x12000000, 0x34ab), 0x120034ab);
  assert.equal(ori32(0xffffffff, 0x1234), 0xffffffff);
});

test("LUI moves the immediate into the upper 16 bits", () => {
  assert.equal(lui32(0x1234), 0x12340000);
});

test("16-bit sign extension handles positive and negative values", () => {
  assert.equal(signExtend16(0x7fff), 32767);
  assert.equal(signExtend16(0x8001), -32767);
  assert.equal(signExtend16(0xffff), -1);
});
