#include <algorithm>
#include <cmath>

namespace {
struct ActorState {
    float x = 0.0f;
    float y = 0.0f;
    float z = 0.0f;
    float vx = 0.0f;
    float vy = 0.0f;
    float vz = 0.0f;
    float yaw = 0.0f;
    float floorY = 0.0f;
    int grounded = 1;
};
ActorState actor;
bool roomWorldMode = false;

float approach(float value, float target, float amount) {
    if (value < target) return std::min(value + amount, target);
    return std::max(value - amount, target);
}
}

#if defined(__EMSCRIPTEN__)
#include <emscripten/emscripten.h>
#define OOT_WEB_EXPORT EMSCRIPTEN_KEEPALIVE
#else
#define OOT_WEB_EXPORT
#endif

extern "C" {
OOT_WEB_EXPORT void oot_web_reset() { actor = ActorState{}; roomWorldMode = false; }

OOT_WEB_EXPORT void oot_web_set_position(float x, float z) {
    actor.x = std::clamp(x, -18.0f, 18.0f);
    actor.z = std::clamp(z, -18.0f, 18.0f);
    actor.y = 0.0f;
    actor.floorY = 0.0f;
    actor.vx = actor.vy = actor.vz = 0.0f;
    actor.grounded = 1;
    roomWorldMode = false;
}

OOT_WEB_EXPORT void oot_web_set_world_mode(int enabled) {
    roomWorldMode = enabled != 0;
}

OOT_WEB_EXPORT void oot_web_set_position3(float x, float y, float z, float yaw) {
    constexpr float coordinateLimit = 10000.0f;
    actor.x = std::clamp(x, -coordinateLimit, coordinateLimit);
    actor.y = std::clamp(y, -coordinateLimit, coordinateLimit);
    actor.z = std::clamp(z, -coordinateLimit, coordinateLimit);
    actor.floorY = actor.y;
    actor.yaw = yaw;
    actor.vx = actor.vy = actor.vz = 0.0f;
    actor.grounded = 1;
}

OOT_WEB_EXPORT void oot_web_step(float moveX, float moveZ, float cameraYaw, int jumpPressed, float dt) {
    dt = std::clamp(dt, 0.0f, 0.05f);
    if (dt <= 0.0f) return;

    const float inputLength = std::sqrt(moveX * moveX + moveZ * moveZ);
    if (inputLength > 1.0f) {
        moveX /= inputLength;
        moveZ /= inputLength;
    }

    const float c = std::cos(cameraYaw);
    const float s = std::sin(cameraYaw);
    const float worldX = moveX * c + moveZ * s;
    const float worldZ = -moveX * s + moveZ * c;
    constexpr float maxSpeed = 4.2f;
    const float targetVX = worldX * maxSpeed;
    const float targetVZ = worldZ * maxSpeed;

    if (inputLength > 0.04f) {
        actor.vx = approach(actor.vx, targetVX, 22.0f * dt);
        actor.vz = approach(actor.vz, targetVZ, 22.0f * dt);
        actor.yaw = std::atan2(actor.vx, -actor.vz);
    } else {
        actor.vx = approach(actor.vx, 0.0f, 13.0f * dt);
        actor.vz = approach(actor.vz, 0.0f, 13.0f * dt);
    }

    if (jumpPressed != 0 && actor.grounded != 0) {
        actor.vy = 6.8f;
        actor.grounded = 0;
    }

    actor.vy -= 18.0f * dt;
    actor.x += actor.vx * dt;
    actor.y += actor.vy * dt;
    actor.z += actor.vz * dt;

    if (actor.y <= actor.floorY) {
        actor.y = actor.floorY;
        actor.vy = 0.0f;
        actor.grounded = 1;
    }

    const float limit = roomWorldMode ? 10000.0f : 18.0f;
    if (actor.x < -limit) { actor.x = -limit; actor.vx = 0.0f; }
    if (actor.x >  limit) { actor.x =  limit; actor.vx = 0.0f; }
    if (actor.z < -limit) { actor.z = -limit; actor.vz = 0.0f; }
    if (actor.z >  limit) { actor.z =  limit; actor.vz = 0.0f; }
}

OOT_WEB_EXPORT float oot_web_get_x() { return actor.x; }
OOT_WEB_EXPORT float oot_web_get_y() { return actor.y; }
OOT_WEB_EXPORT float oot_web_get_z() { return actor.z; }
OOT_WEB_EXPORT float oot_web_get_yaw() { return actor.yaw; }
OOT_WEB_EXPORT float oot_web_get_vx() { return actor.vx; }
OOT_WEB_EXPORT float oot_web_get_vz() { return actor.vz; }
OOT_WEB_EXPORT int oot_web_is_grounded() { return actor.grounded; }
}
