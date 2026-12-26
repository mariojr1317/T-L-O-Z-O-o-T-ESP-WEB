import { mkdir, rm, copyFile } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await copyFile("index.html", "dist/index.html");
await copyFile("styles.css", "dist/styles.css");
console.log("Portal de lanzamiento de Ocarina Web preparado en dist/.");
