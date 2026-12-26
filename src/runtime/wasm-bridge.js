// JavaScript de navegador: carga el módulo C++ compilado a WebAssembly por Actions.

export async function loadOotWasmBridge() {
  const { default: createModule } = await import("../../wasm/oot-bridge.js");
  const module = await createModule();

  return Object.freeze({
    addiu: (rs, immediate16) =>
      module._oot_mips_addiu(rs >>> 0, immediate16 >>> 0) >>> 0,
    ori: (rs, immediate16) =>
      module._oot_mips_ori(rs >>> 0, immediate16 >>> 0) >>> 0,
    lui: (immediate16) =>
      module._oot_mips_lui(immediate16 >>> 0) >>> 0,
    signExtend16: (immediate16) =>
      module._oot_mips_sign_extend_16(immediate16 >>> 0)
  });
}
