// Small, independent proof that C++ can be compiled to WebAssembly and called from JS.
// These are MIPS-compatible 32-bit operations, not copied game code.

#include <cstdint>

#if defined(__EMSCRIPTEN__)
#include <emscripten/emscripten.h>
#define OOT_WASM_EXPORT EMSCRIPTEN_KEEPALIVE
#else
#define OOT_WASM_EXPORT
#endif

extern "C" {

OOT_WASM_EXPORT std::uint32_t oot_mips_addiu(
    std::uint32_t rs,
    std::uint32_t immediate16
) {
    const std::uint32_t low = immediate16 & 0xffffu;
    const std::uint32_t extended =
        (low & 0x8000u) != 0 ? (low | 0xffff0000u) : low;
    return rs + extended;
}

OOT_WASM_EXPORT std::uint32_t oot_mips_ori(
    std::uint32_t rs,
    std::uint32_t immediate16
) {
    return rs | (immediate16 & 0xffffu);
}

OOT_WASM_EXPORT std::uint32_t oot_mips_lui(std::uint32_t immediate16) {
    return (immediate16 & 0xffffu) << 16;
}

OOT_WASM_EXPORT std::int32_t oot_mips_sign_extend_16(std::uint32_t immediate16) {
    const std::uint32_t low = immediate16 & 0xffffu;
    if ((low & 0x8000u) != 0) {
        return static_cast<std::int32_t>(low) - 0x10000;
    }
    return static_cast<std::int32_t>(low);
}

} // extern "C"
