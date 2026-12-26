import { parseRoomDisplayLists } from "./room-mesh.js";

const STEP = 1 / 60;
const DEG = Math.PI / 180;
const WORLD_SCALE = 0.02;
let activeRuntime = null;
let queuedRoomPreview = null;

export function previewRoomInGame(roomBytes, metadata = {}) {
  if (!(roomBytes instanceof Uint8Array)) {
    throw new TypeError("La habitación debe ser un Uint8Array.");
  }
  const preview = { bytes: roomBytes.slice(), metadata: { ...metadata } };
  if (activeRuntime) {
    return activeRuntime.loadRoom(preview);
  }
  queuedRoomPreview = preview;
  return true;
}

function multiply4(out, a, b) {
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 4; row++) {
      out[column * 4 + row] =
        a[row] * b[column * 4] +
        a[4 + row] * b[column * 4 + 1] +
        a[8 + row] * b[column * 4 + 2] +
        a[12 + row] * b[column * 4 + 3];
    }
  }
  return out;
}

function perspective(out, fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

function normalize3(v) {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function lookAt(out, eye, target) {
  const z = normalize3([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
  const x = normalize3(cross3([0, 1, 0], z));
  const y = cross3(z, x);
  out[0] = x[0]; out[1] = y[0]; out[2] = z[0]; out[3] = 0;
  out[4] = x[1]; out[5] = y[1]; out[6] = z[1]; out[7] = 0;
  out[8] = x[2]; out[9] = y[2]; out[10] = z[2]; out[11] = 0;
  out[12] = -dot3(x, eye);
  out[13] = -dot3(y, eye);
  out[14] = -dot3(z, eye);
  out[15] = 1;
  return out;
}

function modelMatrix(out, x, y, z, sx, sy, sz, yaw = 0) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  out.fill(0);
  out[0] = c * sx;
  out[2] = s * sx;
  out[5] = sy;
  out[8] = -s * sz;
  out[10] = c * sz;
  out[12] = x;
  out[13] = y;
  out[14] = z;
  out[15] = 1;
  return out;
}

function cubeGeometry() {
  const faces = [
    [[0, 0, 1], [[-0.5,-0.5,0.5],[0.5,-0.5,0.5],[0.5,0.5,0.5],[-0.5,0.5,0.5]]],
    [[0, 0,-1], [[0.5,-0.5,-0.5],[-0.5,-0.5,-0.5],[-0.5,0.5,-0.5],[0.5,0.5,-0.5]]],
    [[1, 0, 0], [[0.5,-0.5,0.5],[0.5,-0.5,-0.5],[0.5,0.5,-0.5],[0.5,0.5,0.5]]],
    [[-1,0, 0], [[-0.5,-0.5,-0.5],[-0.5,-0.5,0.5],[-0.5,0.5,0.5],[-0.5,0.5,-0.5]]],
    [[0, 1, 0], [[-0.5,0.5,0.5],[0.5,0.5,0.5],[0.5,0.5,-0.5],[-0.5,0.5,-0.5]]],
    [[0,-1, 0], [[-0.5,-0.5,-0.5],[0.5,-0.5,-0.5],[0.5,-0.5,0.5],[-0.5,-0.5,0.5]]]
  ];
  const positions = [];
  const normals = [];
  for (const [normal, points] of faces) {
    for (const index of [0, 1, 2, 0, 2, 3]) {
      positions.push(...points[index]);
      normals.push(...normal);
    }
  }
  return { positions: new Float32Array(positions), normals: new Float32Array(normals) };
}

function sphereGeometry(rows = 10, columns = 14) {
  const positions = [];
  const normals = [];
  for (let row = 0; row < rows; row++) {
    const a0 = Math.PI * row / rows;
    const a1 = Math.PI * (row + 1) / rows;
    for (let column = 0; column < columns; column++) {
      const b0 = 2 * Math.PI * column / columns;
      const b1 = 2 * Math.PI * (column + 1) / columns;
      const points = [
        [Math.sin(a0) * Math.cos(b0), Math.cos(a0), Math.sin(a0) * Math.sin(b0)],
        [Math.sin(a1) * Math.cos(b0), Math.cos(a1), Math.sin(a1) * Math.sin(b0)],
        [Math.sin(a1) * Math.cos(b1), Math.cos(a1), Math.sin(a1) * Math.sin(b1)],
        [Math.sin(a0) * Math.cos(b1), Math.cos(a0), Math.sin(a0) * Math.sin(b1)]
      ];
      for (const index of [0, 2, 1, 0, 3, 2]) {
        positions.push(...points[index]);
        normals.push(...points[index]);
      }
    }
  }
  return { positions: new Float32Array(positions), normals: new Float32Array(normals) };
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error("No se pudo compilar el shader: " + message);
  }
  return shader;
}

function createProgram(gl) {
  const vertexSource = [
    "#version 300 es",
    "precision highp float;",
    "in vec3 aPosition;",
    "in vec3 aNormal;",
    "in vec3 aColor;",
    "uniform mat4 uViewProjection;",
    "uniform mat4 uModel;",
    "out float vLight;",
    "out vec3 vWorldPosition;",
    "out vec3 vColor;",
    "void main() {",
    "  vec4 world = uModel * vec4(aPosition, 1.0);",
    "  vec3 normal = normalize(mat3(uModel) * aNormal);",
    "  vec3 lightDirection = normalize(vec3(-0.35, 0.88, 0.28));",
    "  vLight = 0.52 + 0.48 * max(dot(normal, lightDirection), 0.0);",
    "  vWorldPosition = world.xyz;",
    "  vColor = aColor;",
    "  gl_Position = uViewProjection * world;",
    "}"
  ].join("\n");
  const fragmentSource = [
    "#version 300 es",
    "precision highp float;",
    "uniform vec3 uColor;",
    "uniform vec3 uCameraPosition;",
    "out vec4 outColor;",
    "in float vLight;",
    "in vec3 vWorldPosition;",
    "in vec3 vColor;",
    "void main() {",
    "  vec3 lit = uColor * vColor * vLight;",
    "  float fog = smoothstep(24.0, 48.0, distance(vWorldPosition, uCameraPosition));",
    "  vec3 fogColor = vec3(0.49, 0.68, 0.72);",
    "  outColor = vec4(mix(lit, fogColor, fog), 1.0);",
    "}"
  ].join("\n");
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error("No se pudo enlazar WebGL2: " + gl.getProgramInfoLog(program));
  }
  return program;
}

function createMesh(gl, program, geometry) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const positionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, geometry.positions, gl.STATIC_DRAW);
  const positionLocation = gl.getAttribLocation(program, "aPosition");
  gl.enableVertexAttribArray(positionLocation);
  gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 0, 0);
  const normalBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, geometry.normals, gl.STATIC_DRAW);
  const normalLocation = gl.getAttribLocation(program, "aNormal");
  gl.enableVertexAttribArray(normalLocation);
  gl.vertexAttribPointer(normalLocation, 3, gl.FLOAT, false, 0, 0);

  const colorBuffer = gl.createBuffer();
  const vertexCount = geometry.positions.length / 3;
  const colors = new Float32Array(vertexCount * 3);
  if (geometry.colors && geometry.colors.length >= vertexCount * 3) {
    const sourceStride = geometry.colors.length >= vertexCount * 4 ? 4 : 3;
    for (let i = 0; i < vertexCount; i++) {
      colors[i * 3] = geometry.colors[i * sourceStride];
      colors[i * 3 + 1] = geometry.colors[i * sourceStride + 1];
      colors[i * 3 + 2] = geometry.colors[i * sourceStride + 2];
    }
  } else {
    colors.fill(1);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, colors, gl.STATIC_DRAW);
  const colorAttribute = gl.getAttribLocation(program, "aColor");
  gl.enableVertexAttribArray(colorAttribute);
  gl.vertexAttribPointer(colorAttribute, 3, gl.FLOAT, false, 0, 0);

  gl.bindVertexArray(null);
  return { vao, positionBuffer, normalBuffer, colorBuffer, count: vertexCount };
}

class WebRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext("webgl2", {
      alpha: false, antialias: true, depth: true, powerPreference: "high-performance"
    });
    if (!this.gl) throw new Error("Este navegador no ofrece WebGL2. Activa la aceleración gráfica de Chrome.");
    const gl = this.gl;
    this.program = createProgram(gl);
    gl.useProgram(this.program);
    this.viewProjectionLocation = gl.getUniformLocation(this.program, "uViewProjection");
    this.modelLocation = gl.getUniformLocation(this.program, "uModel");
    this.colorLocation = gl.getUniformLocation(this.program, "uColor");
    this.cameraLocation = gl.getUniformLocation(this.program, "uCameraPosition");
    this.cube = createMesh(gl, this.program, cubeGeometry());
    this.sphere = createMesh(gl, this.program, sphereGeometry());
    this.roomMesh = null;
    this.projection = new Float32Array(16);
    this.view = new Float32Array(16);
    this.viewProjection = new Float32Array(16);
    this.model = new Float32Array(16);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.max(1, Math.floor(rect.width * ratio));
    const height = Math.max(1, Math.floor(rect.height * ratio));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.gl.viewport(0, 0, width, height);
  }

  draw(mesh, x, y, z, sx, sy, sz, color, yaw = 0) {
    const gl = this.gl;
    modelMatrix(this.model, x, y, z, sx, sy, sz, yaw);
    gl.uniformMatrix4fv(this.modelLocation, false, this.model);
    gl.uniform3fv(this.colorLocation, color);
    gl.bindVertexArray(mesh.vao);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  setRoomMesh(geometry) {
    const gl = this.gl;
    if (this.roomMesh) {
      gl.deleteVertexArray(this.roomMesh.vao);
      gl.deleteBuffer(this.roomMesh.positionBuffer);
      gl.deleteBuffer(this.roomMesh.normalBuffer);
      gl.deleteBuffer(this.roomMesh.colorBuffer);
    }
    this.roomMesh = createMesh(gl, this.program, geometry);
    gl.disable(gl.CULL_FACE);
  }

  drawWorld() {
    const green = [0.22, 0.43, 0.24];
    const trunk = [0.31, 0.19, 0.11];
    const leaves = [0.13, 0.34, 0.18];
    this.draw(this.cube, 0, -0.24, 0, 42, 0.48, 42, green);
    this.draw(this.cube, 0, 0.03, -5.5, 2.2, 0.08, 16, [0.52, 0.43, 0.27]);
    this.draw(this.cube, 0, 0.04, -5.5, 2.4, 0.06, 16.2, [0.58, 0.49, 0.32]);

    const trees = [
      [-14,-13],[-9,-16],[-3,-17],[4,-17],[10,-15],[15,-10],
      [16,-3],[16,5],[13,13],[7,16],[0,16],[-8,15],[-15,10],
      [-16,3],[-16,-5],[-11,2],[-7,8],[8,7],[11,1],[4,-10]
    ];
    for (let i = 0; i < trees.length; i++) {
      const [x, z] = trees[i];
      const height = 2.4 + (i % 4) * 0.28;
      this.draw(this.cube, x, height * 0.48, z, 0.48, height, 0.48, trunk);
      this.draw(this.sphere, x, height + 0.55, z, 2.05, 1.9, 2.05, leaves);
      this.draw(this.sphere, x - 0.48, height + 0.25, z + 0.35, 1.2, 1.15, 1.2, [0.17, 0.4, 0.21]);
    }

    const rocks = [[-5, -3, 0.8], [6, -7, 0.7], [8, 5, 0.9], [-10, 6, 0.65]];
    for (const [x, z, size] of rocks) {
      this.draw(this.sphere, x, size * 0.45, z, size * 1.5, size, size * 1.2, [0.39, 0.43, 0.38]);
    }

    for (let i = 0; i < 9; i++) {
      const x = -3.2 + i * 0.8;
      this.draw(this.sphere, x, 0.45, -10.5, 0.22, 0.32, 0.22, i % 2 ? [0.88,0.72,0.3] : [0.8,0.86,0.57]);
    }
  }

  drawPlayer(state, time) {
    const moving = Math.hypot(state.vx, state.vz) > 0.3;
    const swing = moving ? Math.sin(time * 11) * 0.22 : 0;
    const x = state.x;
    const y = state.y;
    const z = state.z;
    const yaw = state.yaw;
    const green = [0.22, 0.56, 0.27];
    const skin = [0.81, 0.61, 0.43];
    const brown = [0.29, 0.18, 0.11];
    const scale = this.roomMesh ? 0.58 : 1;

    this.draw(this.cube, x, y + 1.12 * scale, z, 0.62 * scale, 0.78 * scale, 0.36 * scale, green, yaw);
    this.draw(this.cube, x, y + 0.7 * scale, z, 0.66 * scale, 0.12 * scale, 0.4 * scale, [0.37,0.24,0.12], yaw);
    this.draw(this.sphere, x, y + 1.82 * scale, z, 0.48 * scale, 0.5 * scale, 0.44 * scale, skin);
    this.draw(this.sphere, x, y + 2.02 * scale, z - 0.03 * scale, 0.49 * scale, 0.25 * scale, 0.46 * scale, [0.36,0.23,0.12]);
    this.draw(this.cube, x - 0.39 * scale, y + 1.14 * scale, z, 0.2 * scale, 0.66 * scale, 0.23 * scale, green, yaw + swing);
    this.draw(this.cube, x + 0.39 * scale, y + 1.14 * scale, z, 0.2 * scale, 0.66 * scale, 0.23 * scale, green, yaw - swing);
    this.draw(this.cube, x - 0.18 * scale, y + 0.35 * scale, z + swing * 0.3 * scale, 0.23 * scale, 0.62 * scale, 0.26 * scale, brown, yaw + swing);
    this.draw(this.cube, x + 0.18 * scale, y + 0.35 * scale, z - swing * 0.3 * scale, 0.23 * scale, 0.62 * scale, 0.26 * scale, brown, yaw - swing);
    this.draw(this.cube, x, y + 2.08 * scale, z, 0.08 * scale, 0.08 * scale, 0.49 * scale, [0.37,0.23,0.12], yaw);
  }

  render(state, cameraYaw, time, gemVisible) {
    this.resize();
    const gl = this.gl;
    const eye = [
      state.x + Math.sin(cameraYaw) * 7.2,
      state.y + 4.0,
      state.z + Math.cos(cameraYaw) * 7.2
    ];
    const target = [state.x, state.y + 1.0, state.z];
    perspective(this.projection, 55 * DEG, this.canvas.width / this.canvas.height, 0.1, 90);
    lookAt(this.view, eye, target);
    multiply4(this.viewProjection, this.projection, this.view);

    gl.clearColor(0.48, 0.68, 0.72, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.viewProjectionLocation, false, this.viewProjection);
    gl.uniform3fv(this.cameraLocation, eye);
    if (this.roomMesh) {
      this.draw(this.roomMesh, 0, 0, 0, WORLD_SCALE, WORLD_SCALE, WORLD_SCALE, [1, 1, 1]);
    } else {
      this.drawWorld();
      if (gemVisible) {
        this.draw(this.sphere, 0, 0.72, -8, 0.42, 0.62, 0.42, [0.1, 0.78, 0.9]);
      }
    }
    this.drawPlayer(state, time);
    gl.bindVertexArray(null);
  }
}

export async function startWebGame() {
  const canvas = document.querySelector("#game-canvas");
  const status = document.querySelector("#game-status");
  const message = document.querySelector("#game-message");
  const gemsLabel = document.querySelector("#game-gems");
  const pauseButton = document.querySelector("#game-pause");
  if (!canvas || !status || !message || !gemsLabel || !pauseButton) return;

  try {
    const { default: createModule } = await import("../../wasm/oot-web-core.js");
    const core = await createModule();
    core._oot_web_reset();
    let renderer;
    try {
      renderer = new WebRenderer(canvas);
    } catch (error) {
      status.textContent = "Renderizador no disponible";
      message.textContent = error instanceof Error ? error.message : String(error);
      return;
    }

    const keys = new Set();
    let cameraYaw = 0;
    let jumpQueued = false;
    let padJumpWasDown = false;
    let paused = false;
    let dragging = false;
    let lastPointerX = 0;
    let lastFrame = 0;
    let accumulator = 0;
    let collected = false;
    let elapsed = 0;
    let roomLoaded = false;
    let roomSpawn = { x: 0, y: 0, z: 0, yaw: 0 };
    let roomLabel = "";

    function loadRoomPreview(preview) {
      try {
        const geometry = parseRoomDisplayLists(preview.bytes);
        renderer.setRoomMesh(geometry);
        roomSpawn = preview.metadata.spawn && Number.isFinite(preview.metadata.spawn.x)
          ? preview.metadata.spawn
          : { x: 0, y: 0, z: 0, yaw: 0 };
        roomLabel = String(preview.metadata.label || "Habitación extraída de la ROM");
        core._oot_web_set_world_mode(1);
        core._oot_web_set_position3(
          roomSpawn.x * WORLD_SCALE,
          roomSpawn.y * WORLD_SCALE,
          roomSpawn.z * WORLD_SCALE,
          (Number(roomSpawn.yaw) || 0) / 65536 * Math.PI * 2
        );
        cameraYaw = (Number(roomSpawn.yaw) || 0) / 65536 * Math.PI * 2;
        roomLoaded = true;
        collected = false;
        gemsLabel.textContent = "Malla: " + geometry.triangleCount.toLocaleString("es") + " triángulos";
        status.textContent = roomLabel + " · " + geometry.triangleCount + " triángulos WebGL2";
        const warnings = [];
        if (geometry.unsupportedSegments.length) {
          warnings.push("Segmentos externos omitidos: " + geometry.unsupportedSegments.map(v => "0x" + v.toString(16)).join(", "));
        }
        if (geometry.hitLimit) warnings.push("Se alcanzó el límite de comandos/triángulos del prototipo.");
        if (geometry.skippedTriangles) warnings.push(geometry.skippedTriangles + " triángulos omitidos por vértices no disponibles.");
        message.textContent = "Geometría original cargada. WASD/flechas para moverte, Espacio para saltar y arrastra para girar. Colisiones aún no activas." +
          (warnings.length ? " · " + warnings.join(" · ") : "");
        return geometry;
      } catch (error) {
        status.textContent = "No se pudo cargar esa habitación en el renderizador.";
        message.textContent = error instanceof Error ? error.message : String(error);
        return null;
      }
    }

    try {
      const saved = JSON.parse(localStorage.getItem("oot-web-runtime-save") || "null");
      if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.z)) {
        core._oot_web_set_position(saved.x, saved.z);
        cameraYaw = Number.isFinite(saved.cameraYaw) ? saved.cameraYaw : 0;
        collected = saved.collected === true;
      }
    } catch {
      // Storage is optional; the runtime remains playable without it.
    }

    function setPaused(value) {
      paused = value;
      pauseButton.textContent = paused ? "Continuar" : "Pausar";
      message.textContent = paused
        ? "Pausado. Pulsa Continuar o P para volver."
        : roomLoaded
          ? "Explora la habitación cargada. Las colisiones aún no están implementadas."
          : "Explora el claro y recoge la esfera azul.";
      accumulator = 0;
    }

    function saveGame() {
      const data = {
        x: core._oot_web_get_x(),
        y: core._oot_web_get_y(),
        z: core._oot_web_get_z(),
        cameraYaw,
        collected
      };
      try {
        localStorage.setItem("oot-web-runtime-save", JSON.stringify(data));
        message.textContent = "Partida de prueba guardada en este navegador.";
      } catch {
        message.textContent = "El navegador bloqueó el guardado local.";
      }
    }

    function resetGame() {
      if (roomLoaded) {
        core._oot_web_set_world_mode(1);
        core._oot_web_set_position3(
          roomSpawn.x * WORLD_SCALE,
          roomSpawn.y * WORLD_SCALE,
          roomSpawn.z * WORLD_SCALE,
          (Number(roomSpawn.yaw) || 0) / 65536 * Math.PI * 2
        );
        cameraYaw = (Number(roomSpawn.yaw) || 0) / 65536 * Math.PI * 2;
      } else {
        core._oot_web_set_world_mode(0);
        core._oot_web_reset();
        cameraYaw = 0;
      }
      collected = false;
      gemsLabel.textContent = roomLoaded ? "Malla cargada" : "Objeto: 0/1";
      try { localStorage.removeItem("oot-web-runtime-save"); } catch {}
      message.textContent = "Inicio reiniciado.";
      setPaused(false);
    }

    function onKeyDown(event) {
      const key = event.key.toLowerCase();
      if (["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"," "].includes(key)) {
        event.preventDefault();
      }
      if (event.code === "Space" && !event.repeat) jumpQueued = true;
      if (key === "p" && !event.repeat) setPaused(!paused);
      keys.add(key);
    }
    function onKeyUp(event) {
      keys.delete(event.key.toLowerCase());
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", () => keys.clear());

    canvas.addEventListener("pointerdown", (event) => {
      dragging = true;
      lastPointerX = event.clientX;
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      cameraYaw -= (event.clientX - lastPointerX) * 0.006;
      lastPointerX = event.clientX;
    });
    const stopDragging = () => { dragging = false; };
    canvas.addEventListener("pointerup", stopDragging);
    canvas.addEventListener("pointercancel", stopDragging);

    document.querySelector("#game-save")?.addEventListener("click", saveGame);
    document.querySelector("#game-reset")?.addEventListener("click", resetGame);
    document.querySelector("#game-fullscreen")?.addEventListener("click", () => {
      if (canvas.requestFullscreen) canvas.requestFullscreen().catch(() => {});
    });
    pauseButton.addEventListener("click", () => setPaused(!paused));

    function readInput() {
      let x = (keys.has("d") || keys.has("arrowright") ? 1 : 0) -
              (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
      let z = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) -
              (keys.has("w") || keys.has("arrowup") ? 1 : 0);
      let padJumpDown = false;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const pad of pads) {
        if (!pad) continue;
        const px = pad.axes[0] || 0;
        const pz = pad.axes[1] || 0;
        if (Math.abs(px) > 0.16 || Math.abs(pz) > 0.16) {
          x = px;
          z = pz;
        }
        if (pad.buttons[0]?.pressed) padJumpDown = true;
      }
      if (padJumpDown && !padJumpWasDown) jumpQueued = true;
      padJumpWasDown = padJumpDown;
      const length = Math.hypot(x, z);
      if (length > 1) { x /= length; z /= length; }
      return { x, z };
    }

    function frame(now) {
      if (!lastFrame) lastFrame = now;
      const delta = Math.min((now - lastFrame) / 1000, 0.1);
      lastFrame = now;
      if (!paused && !document.hidden) {
        accumulator = Math.min(accumulator + delta, STEP * 6);
        const input = readInput();
        let steps = 0;
        while (accumulator >= STEP && steps < 6) {
          core._oot_web_step(input.x, input.z, cameraYaw, jumpQueued ? 1 : 0, STEP);
          jumpQueued = false;
          accumulator -= STEP;
          steps++;
          elapsed += STEP;
        }
        if (steps === 6 && accumulator >= STEP) accumulator = 0;
      }

      const state = {
        x: core._oot_web_get_x(),
        y: core._oot_web_get_y(),
        z: core._oot_web_get_z(),
        yaw: core._oot_web_get_yaw(),
        vx: core._oot_web_get_vx(),
        vz: core._oot_web_get_vz()
      };
      if (!roomLoaded && !collected && Math.hypot(state.x, state.z + 8) < 1.05) {
        collected = true;
        message.textContent = "¡Esfera azul recogida! Detección de objetos verificada.";
        gemsLabel.textContent = "Objeto: 1/1";
      }
      renderer.render(state, cameraYaw, elapsed, !roomLoaded && !collected);
      requestAnimationFrame(frame);
    }

    if (collected) gemsLabel.textContent = "Objeto: 1/1";
    status.textContent = "WASM activo · WebGL2 activo · simulación fija 60 Hz";
    message.textContent = "WASD o flechas para moverte · Espacio para saltar · arrastra para girar la cámara. Selecciona una habitación en el inspector ROM para cargar geometría original.";
    activeRuntime = { loadRoom: loadRoomPreview };
    if (queuedRoomPreview) {
      const pending = queuedRoomPreview;
      queuedRoomPreview = null;
      loadRoomPreview(pending);
    }
    document.addEventListener("visibilitychange", () => { lastFrame = 0; accumulator = 0; });
    requestAnimationFrame(frame);
  } catch (error) {
    status.textContent = "No se pudo iniciar el runtime";
    message.textContent = error instanceof Error ? error.message : String(error);
  }
}
