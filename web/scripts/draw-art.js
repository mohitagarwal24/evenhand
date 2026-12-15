import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { bounds, opsToSVG, sceneOps } from "../src/iso/engine.js";
import { resolveScene, sceneBounds } from "../src/iso/morph.js";
import { assembly, settlementStack, statics } from "../src/iso/scenes.js";

const out = resolve(import.meta.dirname, "../public/art");
mkdirSync(out, { recursive: true });

const stackBox = sceneBounds(settlementStack);
for (const [name, scene] of Object.entries(statics)) {
  const ops = scene.stack !== undefined ? sceneOps(resolveScene(settlementStack, scene.stack)) : sceneOps(scene);
  const box = scene.stack !== undefined ? stackBox : bounds(ops);
  writeFileSync(resolve(out, `${name}.svg`), opsToSVG(ops, box));
}
writeFileSync(resolve(out, "assembly.svg"), opsToSVG(sceneOps(resolveScene(assembly, 1)), sceneBounds(assembly)));
console.log(`Wrote ${Object.keys(statics).length + 1} scenes to public/art`);
