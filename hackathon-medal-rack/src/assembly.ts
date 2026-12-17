import type { Cmd, RackParams } from "./parameters.ts";
import { parameterCommands, num } from "./parameters.ts";
import { frameCommands } from "./frame.ts";
import { mountingCommands } from "./mounting.ts";
import { railCommands } from "./rails.ts";
import { panelCommands } from "./panel.ts";
import { headerCommands } from "./header.ts";
import { hookCommands } from "./hooks.ts";
import { decorationCommands } from "./decoration.ts";

export function frameStageCommands(p: RackParams): Cmd[] {
  return [
    ...parameterCommands(p),
    ...frameCommands(p),
    ...railCommands(p),
    ...mountingCommands(p),
    ...panelCommands(p),
  ];
}

export function structuralStageCommands(p: RackParams): Cmd[] {
  return [...frameStageCommands(p), ...headerCommands(p), ...hookCommands(p)];
}

export function decoratedStageCommands(p: RackParams): Cmd[] {
  return [...structuralStageCommands(p), ...decorationCommands(p)];
}

export function appearanceCommands(p: RackParams): Cmd[] {
  return [
    {
      command: "appearance.assign",
      params: { bodies: ["Frame", "DisplayPanel"], color: String(p.primary_color) },
    },
    {
      command: "appearance.assign",
      params: { bodies: ["HeaderText", "Decor"], color: String(p.accent_color) },
    },
  ];
}

export function assemblyCommands(p: RackParams): Cmd[] {
  return [...decoratedStageCommands(p), ...appearanceCommands(p)];
}

export function modularCommands(p: RackParams): Cmd[] {
  return [...decoratedStageCommands(p), ...appearanceCommands(p)];
}
