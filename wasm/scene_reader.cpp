#include <cstddef>
#include <cstdint>
#include <cstring>
#include <vector>

#if defined(__EMSCRIPTEN__)
#include <emscripten/emscripten.h>
#define OOT_SCENE_EXPORT EMSCRIPTEN_KEEPALIVE
#else
#define OOT_SCENE_EXPORT
#endif

namespace {
constexpr std::size_t MAX_INPUT = 32u * 1024u * 1024u;
constexpr std::size_t MAX_OUTPUT = 32u * 1024u * 1024u;
constexpr std::size_t MAX_COMMANDS = 256;
constexpr std::size_t MAX_ACTORS = 512;
constexpr std::size_t MAX_ROOMS = 256;

struct Command { std::uint8_t id, count; std::uint32_t data; };
struct Actor {
    std::int16_t id, x, y, z, rx, ry, rz, params;
    std::uint8_t player;
};
struct Room { std::uint32_t start, end; };

std::vector<std::uint8_t> bytes;
std::vector<Command> commands;
std::vector<Actor> actors;
std::vector<Room> rooms;
int status = 0, compression = 0, playerCount = 0;
int collisionPresent = 0, spawnPresent = 0, roomShape = -1, unresolved = 0;
std::uint32_t inputSize = 0, spawnPointer = 0;

std::uint16_t be16(const std::uint8_t* p) {
    return static_cast<std::uint16_t>((std::uint16_t(p[0]) << 8) | p[1]);
}
std::uint32_t be32(const std::uint8_t* p) {
    return (std::uint32_t(p[0]) << 24) | (std::uint32_t(p[1]) << 16) |
           (std::uint32_t(p[2]) << 8) | std::uint32_t(p[3]);
}
bool magic(const std::uint8_t* p, std::size_t n, const char* value) {
    return n >= 4 && std::memcmp(p, value, 4) == 0;
}
void reset() {
    bytes.clear(); commands.clear(); actors.clear(); rooms.clear();
    compression = 0; playerCount = 0; collisionPresent = 0;
    spawnPresent = 0; roomShape = -1; unresolved = 0;
    inputSize = 0; spawnPointer = 0;
}
bool yaz0(const std::uint8_t* src, std::size_t size, std::vector<std::uint8_t>& out) {
    if (size < 16) return false;
    const std::uint32_t wanted = be32(src + 4);
    if (!wanted || wanted > MAX_OUTPUT) return false;
    out.assign(wanted, 0);
    std::size_t si = 16, di = 0;
    std::uint8_t code = 0;
    int bits = 0;
    while (di < out.size()) {
        if (bits == 0) {
            if (si >= size) return false;
            code = src[si++];
            bits = 8;
        }
        if (code & 0x80u) {
            if (si >= size) return false;
            out[di++] = src[si++];
        } else {
            if (si + 2 > size) return false;
            const std::uint8_t a = src[si++], b = src[si++];
            const std::size_t distance = ((std::size_t(a) & 0x0Fu) << 8 | b) + 1u;
            std::size_t length = a >> 4;
            if (!length) {
                if (si >= size) return false;
                length = std::size_t(src[si++]) + 0x12u;
            } else length += 2u;
            if (distance > di) return false;
            for (std::size_t i = 0; i < length && di < out.size(); ++i) {
                out[di] = out[di - distance];
                ++di;
            }
        }
        code = std::uint8_t(code << 1);
        --bits;
    }
    return true;
}
bool mio0(const std::uint8_t* src, std::size_t size, std::vector<std::uint8_t>& out) {
    if (size < 16) return false;
    const std::uint32_t wanted = be32(src + 4);
    const std::uint32_t compStart = be32(src + 8);
    const std::uint32_t rawStart = be32(src + 12);
    if (!wanted || wanted > MAX_OUTPUT || compStart < 16 || rawStart < 16 ||
        compStart > size || rawStart > size) return false;
    out.assign(wanted, 0);
    std::size_t ctrl = 16, comp = compStart, raw = rawStart, di = 0;
    std::uint8_t mask = 0;
    int bits = 0;
    while (di < out.size()) {
        if (bits == 0) {
            if (ctrl >= size) return false;
            mask = src[ctrl++];
            bits = 8;
        }
        if (mask & 0x80u) {
            if (raw >= size) return false;
            out[di++] = src[raw++];
        } else {
            if (comp + 2 > size) return false;
            const std::uint8_t a = src[comp++], b = src[comp++];
            const std::size_t length = std::size_t(a >> 4) + 3u;
            const std::size_t distance = ((std::size_t(a & 0x0Fu) << 8) | b) + 1u;
            if (distance > di) return false;
            for (std::size_t i = 0; i < length && di < out.size(); ++i) {
                out[di] = out[di - distance];
                ++di;
            }
        }
        mask = std::uint8_t(mask << 1);
        --bits;
    }
    return true;
}
// Interpret segment 2 pointers relative to this already-extracted scene.
// Segment 0 is also accepted for buffers that have already been relocated.
int resolve(std::uint32_t address, std::size_t length, std::size_t& offset) {
    const std::uint8_t segment = std::uint8_t(address >> 24);
    if (segment != 0 && segment != 2) return 0;
    offset = address & 0x00FFFFFFu;
    if (offset > bytes.size() || length > bytes.size() - offset) return -1;
    return 1;
}
int readActorList(const Command& c, bool isPlayer) {
    if (!c.count) return 1;
    if (actors.size() + c.count > MAX_ACTORS) return -5;
    std::size_t off = 0;
    const int found = resolve(c.data, std::size_t(c.count) * 16u, off);
    if (found == 0) { ++unresolved; return 1; }
    if (found < 0) return -4;
    for (std::size_t i = 0; i < c.count; ++i) {
        const std::uint8_t* p = bytes.data() + off + i * 16u;
        actors.push_back({
            static_cast<std::int16_t>(be16(p)),
            static_cast<std::int16_t>(be16(p + 2)),
            static_cast<std::int16_t>(be16(p + 4)),
            static_cast<std::int16_t>(be16(p + 6)),
            static_cast<std::int16_t>(be16(p + 8)),
            static_cast<std::int16_t>(be16(p + 10)),
            static_cast<std::int16_t>(be16(p + 12)),
            static_cast<std::int16_t>(be16(p + 14)),
            static_cast<std::uint8_t>(isPlayer ? 1 : 0)
        });
    }
    return 1;
}
int parseReferences() {
    for (const Command& c : commands) {
        if (c.id == 0x00) {
            playerCount = c.count;
            const int r = readActorList(c, true);
            if (r < 0) return r;
        } else if (c.id == 0x01) {
            const int r = readActorList(c, false);
            if (r < 0) return r;
        } else if (c.id == 0x04 && c.count) {
            if (rooms.size() + c.count > MAX_ROOMS) return -5;
            std::size_t off = 0;
            const int found = resolve(c.data, std::size_t(c.count) * 8u, off);
            if (found == 0) ++unresolved;
            else if (found < 0) return -4;
            else for (std::size_t i = 0; i < c.count; ++i) {
                const std::uint8_t* p = bytes.data() + off + i * 8u;
                rooms.push_back({be32(p), be32(p + 4)});
            }
        } else if (c.id == 0x06) {
            spawnPointer = c.data;
            spawnPresent = c.data != 0;
        } else if (c.id == 0x03 && c.data != 0) {
            collisionPresent = 1;
        } else if (c.id == 0x0A && c.data != 0) {
            std::size_t off = 0;
            const int found = resolve(c.data, 1, off);
            if (found == 0) ++unresolved;
            else if (found < 0) return -4;
            else {
                roomShape = bytes[off];
                if (roomShape < 0 || roomShape > 2) return -7;
            }
        }
    }
    return 1;
}
} // namespace

extern "C" {
OOT_SCENE_EXPORT int oot_scene_load(const std::uint8_t* input, std::uint32_t size) {
    reset(); status = 0;
    if (!input || size < 8 || size > MAX_INPUT) return status = -1;
    inputSize = size;
    std::vector<std::uint8_t> decoded;
    bool ok = true;
    if (magic(input, size, "Yaz0")) { compression = 1; ok = yaz0(input, size, decoded); }
    else if (magic(input, size, "MIO0")) { compression = 2; ok = mio0(input, size, decoded); }
    else decoded.assign(input, input + size);
    if (!ok || decoded.size() < 8) return status = -8;
    bytes.swap(decoded);

    bool ended = false;
    for (std::size_t off = 0; off + 8 <= bytes.size() && commands.size() < MAX_COMMANDS; off += 8) {
        const std::uint8_t* p = bytes.data() + off;
        const std::uint8_t id = p[0], count = p[1];
        if (be16(p + 2) != 0) return status = -2;
        if (id > 0x19) return status = -7;
        const std::uint32_t data = be32(p + 4);
        commands.push_back({id, count, data});
        if (id == 0x14) {
            if (count != 0 || data != 0) return status = -6;
            ended = true;
            break;
        }
    }
    if (!ended) return status = -3;
    const int refs = parseReferences();
    if (refs < 0) return status = refs;
    return status = 1;
}
OOT_SCENE_EXPORT int oot_scene_get_status() { return status; }
OOT_SCENE_EXPORT int oot_scene_is_compressed() { return compression; }
OOT_SCENE_EXPORT int oot_scene_get_input_size() { return int(inputSize); }
OOT_SCENE_EXPORT int oot_scene_get_decoded_size() { return int(bytes.size()); }
OOT_SCENE_EXPORT int oot_scene_get_command_count() { return int(commands.size()); }
OOT_SCENE_EXPORT int oot_scene_get_command_id(int i) { return i >= 0 && std::size_t(i) < commands.size() ? commands[std::size_t(i)].id : -1; }
OOT_SCENE_EXPORT int oot_scene_get_command_count_field(int i) { return i >= 0 && std::size_t(i) < commands.size() ? commands[std::size_t(i)].count : -1; }
OOT_SCENE_EXPORT std::uint32_t oot_scene_get_command_data(int i) { return i >= 0 && std::size_t(i) < commands.size() ? commands[std::size_t(i)].data : 0; }
OOT_SCENE_EXPORT int oot_scene_get_actor_count() { return int(actors.size()); }
OOT_SCENE_EXPORT int oot_scene_get_player_entry_count() { return playerCount; }
OOT_SCENE_EXPORT int oot_scene_actor_is_player(int i) { return i >= 0 && std::size_t(i) < actors.size() ? actors[std::size_t(i)].player : 0; }
OOT_SCENE_EXPORT int oot_scene_get_actor_id(int i) { return i >= 0 && std::size_t(i) < actors.size() ? actors[std::size_t(i)].id : 0; }
OOT_SCENE_EXPORT int oot_scene_get_actor_x(int i) { return i >= 0 && std::size_t(i) < actors.size() ? actors[std::size_t(i)].x : 0; }
OOT_SCENE_EXPORT int oot_scene_get_actor_y(int i) { return i >= 0 && std::size_t(i) < actors.size() ? actors[std::size_t(i)].y : 0; }
OOT_SCENE_EXPORT int oot_scene_get_actor_z(int i) { return i >= 0 && std::size_t(i) < actors.size() ? actors[std::size_t(i)].z : 0; }
OOT_SCENE_EXPORT int oot_scene_get_actor_rot_x(int i) { return i >= 0 && std::size_t(i) < actors.size() ? actors[std::size_t(i)].rx : 0; }
OOT_SCENE_EXPORT int oot_scene_get_actor_rot_y(int i) { return i >= 0 && std::size_t(i) < actors.size() ? actors[std::size_t(i)].ry : 0; }
OOT_SCENE_EXPORT int oot_scene_get_actor_rot_z(int i) { return i >= 0 && std::size_t(i) < actors.size() ? actors[std::size_t(i)].rz : 0; }
OOT_SCENE_EXPORT int oot_scene_get_actor_params(int i) { return i >= 0 && std::size_t(i) < actors.size() ? actors[std::size_t(i)].params : 0; }
OOT_SCENE_EXPORT int oot_scene_get_room_count() { return int(rooms.size()); }
OOT_SCENE_EXPORT std::uint32_t oot_scene_get_room_start(int i) { return i >= 0 && std::size_t(i) < rooms.size() ? rooms[std::size_t(i)].start : 0; }
OOT_SCENE_EXPORT std::uint32_t oot_scene_get_room_end(int i) { return i >= 0 && std::size_t(i) < rooms.size() ? rooms[std::size_t(i)].end : 0; }
OOT_SCENE_EXPORT int oot_scene_has_spawn_list() { return spawnPresent; }
OOT_SCENE_EXPORT std::uint32_t oot_scene_get_spawn_pointer() { return spawnPointer; }
OOT_SCENE_EXPORT int oot_scene_has_collision() { return collisionPresent; }
OOT_SCENE_EXPORT int oot_scene_get_room_shape() { return roomShape; }
OOT_SCENE_EXPORT int oot_scene_get_unresolved_pointer_count() { return unresolved; }
}