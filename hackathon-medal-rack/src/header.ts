import type { Cmd, RackParams } from "./parameters.ts";

// Stage 04 — real raised HACKATHON typography, separate blue body.
export function headerCommands(p: RackParams): Cmd[] {
  const text = String(p.header_text);
  const letters = Array.from(text).length;
  const others = Array.from({ length: Math.max(0, letters - 1) }, (_, i) => `HeaderText (${i + 2})`);
  const cmds: Cmd[] = [
    {
      command: "sketch.create",
      params: { plane: "XY", offset: "frame_thickness", name: "HeaderTextSketch" },
    },
    {
      command: "sketch.text",
      params: {
        text,
        at: [0, "rack_height/2 - header_height/2"],
        height: "text_height",
        font: "Noto Sans",
        bold: true,
        align: "center",
        vertical_align: "middle",
        letter_spacing: "text_letter_spacing",
      },
    },
    { command: "sketch.solve", params: {} },
    { command: "sketch.finish", params: {} },
    {
      command: "solid.extrude",
      params: {
        distance: "text_extrusion",
        operation: "new",
        name: "HeaderTextExtrusion",
        body_name: "HeaderText",
      },
    },
  ];
  if (others.length) {
    cmds.push({
      command: "solid.combine",
      params: {
        target: "HeaderText",
        tools: others,
        operation: "join",
        touching: "one_body",
        name: "JoinHeaderLetters",
      },
    });
  }
  return cmds;
}
