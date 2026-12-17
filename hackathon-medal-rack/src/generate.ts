import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { RackParams } from "./parameters.ts";
import {
  assemblyCommands,
  decoratedStageCommands,
  frameStageCommands,
  structuralStageCommands,
} from "./assembly.ts";
import { hookCouponCommands } from "./hooks.ts";
import { parameterCommands } from "./parameters.ts";
import { modularAssemblyCommands, modularPlan } from "./joints.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const params: RackParams = JSON.parse(readFileSync(join(root, "config/parameters.json"), "utf8"));

for (const dir of ["commands", "models", "output/reports", "output/step", "output/stl", "output/3mf", "output/previews"]) {
  mkdirSync(join(root, dir), { recursive: true });
}

const scripts: Record<string, unknown[]> = {
  "commands/frame.json": frameStageCommands(params),
  "commands/hooks.json": structuralStageCommands(params),
  "commands/decoration.json": decoratedStageCommands(params),
  "commands/assembly.json": assemblyCommands(params),
  "commands/modular.json": [...assemblyCommands(params), ...modularAssemblyCommands(params)],
  "commands/hook_coupon.json": [...parameterCommands(params), ...hookCouponCommands(params)],
};

for (const [rel, commands] of Object.entries(scripts)) {
  writeFileSync(join(root, rel), JSON.stringify({ commands }, null, 2) + "\n");
}
writeFileSync(
  join(root, "output/reports/modular_plan.json"),
  JSON.stringify(modularPlan(params), null, 2) + "\n",
);

// Step-export scripts for printable parts extracted from the modular design.
const plan = modularPlan(params);
const modularParts = [
  "Frame_TL", "Frame_TR", "Frame_BL", "Frame_BR",
  "DisplayPanel", "HeaderText", "Decor_TL", "Decor_TR", "Decor_BL", "Decor_BR",
  ...plan.jointPositions.map((_, i) => `JointPin${i + 1}`),
];
writeFileSync(
  join(root, "commands/export_modular_parts.json"),
  JSON.stringify({
    commands: modularParts.map((name) => ({
      command: "file.export_stl",
      params: { path: `output/stl/parts/${name}.stl`, bodies: [name] },
    })),
  }, null, 2) + "\n",
);
const fullParts = ["Frame", "DisplayPanel", "HeaderText", "Decor"];
writeFileSync(
  join(root, "commands/export_full_parts.json"),
  JSON.stringify({
    commands: fullParts.map((name) => ({
      command: "file.export_stl",
      params: { path: `output/stl/parts/full/${name}.stl`, bodies: [name] },
    })),
  }, null, 2) + "\n",
);
console.log(`generated ${Object.keys(scripts).length} SolidCraft command scripts from config/parameters.json`);

// Each 3MF keeps the two materials in registration, including side stripes.
writeFileSync(
  join(root, "commands/export_quadrants.json"),
  JSON.stringify({
    commands: ["TL", "TR", "BL", "BR"].map((suffix) => ({
      command: "file.export",
      params: { path: `output/3mf/Quadrant_${suffix}.3mf`, bodies: [`Frame_${suffix}`, `Decor_${suffix}`] },
    })),
  }, null, 2) + "\n",
);
