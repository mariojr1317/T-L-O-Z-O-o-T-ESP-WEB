// Referencia JavaScript de unas pocas operaciones MIPS de 32 bits.
// Se usa para comprobar que el módulo C++/WebAssembly produce el mismo resultado.

export function signExtend16(value) {
  const low = value & 0xffff;
  return low & 0x8000 ? low - 0x10000 : low;
}

export function addiu32(rs, immediate16) {
  return (rs + signExtend16(immediate16)) >>> 0;
}

export function ori32(rs, immediate16) {
  return (rs | (immediate16 & 0xffff)) >>> 0;
}

export function lui32(immediate16) {
  return ((immediate16 & 0xffff) << 16) >>> 0;
}
