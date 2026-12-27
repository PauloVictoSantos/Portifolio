/** Estados do mascote: função pura, estado + evento → novo estado. Evento que não cabe é descartado. */

import { CONFIG } from "./physics.ts";

export type MascotState = "idle" | "walk" | "jump" | "fall" | "glide" | "land" | "build" | "hidden";

export type MascotEvent =
  | { type: "hide" }
  | { type: "show" }
  | { type: "scroll"; speed: number }
  | { type: "scrollStop" }
  | { type: "floorLost" }
  | { type: "noFloor" }
  | { type: "landed" }
  | { type: "landDone" }
  | { type: "walk" }
  | { type: "arrived" }
  | { type: "jump" }
  | { type: "apex" }
  | { type: "build" }
  | { type: "buildEnd" };

export function next(state: MascotState, event: MascotEvent): MascotState {
  if (state === "hidden") return event.type === "show" ? "idle" : state;
  switch (event.type) {
    case "hide":
      return "hidden";
    case "show":
      return state;
    case "scroll":
      return Math.abs(event.speed) > CONFIG.fastScroll ? "glide" : state;
    case "scrollStop":
      return state === "glide" ? "fall" : state;
    case "floorLost":
      return state === "glide" ? state : "fall";
    case "noFloor":
      return "idle";
    case "landed":
      return state === "fall" ? "land" : state;
    case "landDone":
      return state === "land" ? "idle" : state;
    case "walk":
      return state === "idle" ? "walk" : state;
    case "arrived":
      return state === "walk" ? "idle" : state;
    case "jump":
      return state === "idle" ? "jump" : state;
    case "apex":
      return state === "jump" ? "fall" : state;
    case "build":
      return state === "idle" ? "build" : state;
    case "buildEnd":
      return state === "build" ? "idle" : state;
  }
}
