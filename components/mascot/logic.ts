/** Estados do mascote: função pura, estado + evento → novo estado. Evento que não cabe é descartado. */

import { CONFIG } from "./physics.ts";

export type MascotState =
  | "idle"
  | "walk"
  | "jump"
  | "fall"
  | "glide"
  | "land"
  | "wave"
  | "talk"
  | "point"
  | "watch"
  | "carry"
  | "deliver"
  | "celebrate"
  | "sad"
  | "build"
  | "sleep"
  | "hidden";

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
  | { type: "buildEnd" }
  | { type: "watch" }
  | { type: "blur" }
  | { type: "point" }
  | { type: "wave" }
  | { type: "talk" }
  | { type: "poke" }
  | { type: "sleep" }
  | { type: "wake" }
  /** Fim da pose com duração marcada. */
  | { type: "poseDone" }
  | { type: "send" }
  | { type: "sent" }
  | { type: "failed" }
  | { type: "delivered" };

/** Prioridade: número menor vence. */
const RANK: Record<MascotState, number> = {
  hidden: 1,
  carry: 2,
  deliver: 2,
  celebrate: 2,
  sad: 2,
  glide: 3,
  fall: 3,
  land: 3,
  jump: 3,
  point: 4,
  watch: 4,
  build: 6,
  wave: 7,
  talk: 7,
  walk: 8,
  sleep: 8,
  idle: 8,
};

/** O clique nele vence a montagem e as falas automáticas. */
const POKE_RANK = 5;

export const isSending = (state: MascotState) => RANK[state] === 2;
const isAirborne = (state: MascotState) => RANK[state] === 3;
const POSES: MascotState[] = ["point", "wave", "talk", "celebrate", "sad"];

export function next(state: MascotState, event: MascotEvent): MascotState {
  if (state === "hidden") return event.type === "show" ? "idle" : state;
  const enter = (to: MascotState) => (RANK[state] >= RANK[to] ? to : state);
  switch (event.type) {
    case "hide":
      return "hidden";
    case "show":
      return state;
    case "scroll":
      return Math.abs(event.speed) > CONFIG.fastScroll ? enter("glide") : state;
    case "scrollStop":
      return state === "glide" ? "fall" : state;
    case "floorLost":
      return state === "glide" ? state : enter("fall");
    case "noFloor":
      return isSending(state) ? state : "idle";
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
    case "watch":
    case "point":
      return enter(event.type);
    case "blur":
      return state === "watch" ? "idle" : state;
    case "wave":
    case "talk":
      return enter(event.type);
    case "poke":
      return RANK[state] > POKE_RANK ? "talk" : state;
    case "sleep":
      return state === "idle" ? "sleep" : state;
    case "wake":
      return state === "sleep" ? "idle" : state;
    case "poseDone":
      return POSES.includes(state) ? "idle" : state;
    // o resultado do envio só espera o pouso
    case "send":
      return isAirborne(state) ? state : "carry";
    case "sent":
      return state === "carry" ? "deliver" : state;
    case "failed":
      return state === "carry" ? "sad" : state;
    case "delivered":
      return state === "deliver" ? "celebrate" : state;
  }
}
