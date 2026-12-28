"use client";

/**
 * Mascote: escuta o navegador, chama a lógica e a física e escreve direto no elemento.
 * Coordenadas da tela; `y` é a altura dos pés. O loop só roda enquanto há movimento.
 */

import { useEffect, useRef, type CSSProperties } from "react";
import { subscribeContact, type ContactEvent, type ContactField } from "@/lib/contact-link";
import { Sprite } from "@/components/ui/sprite";
import { isMascotHidden, subscribeMascot } from "@/lib/mascot-visibility";
import { getPyramid, type StagePose } from "@/lib/stage-link";
import { useMedia } from "@/lib/use-media";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { isSending, next, type MascotEvent, type MascotState } from "./logic.ts";
import { LINKED, pickClick, SPEECH, type SpeechKey } from "./speech.ts";
import {
  airStep,
  arc,
  CONFIG,
  freeSpans,
  isStandable,
  launch,
  nearestX,
  pickCorner,
  pickSpot,
  placeBalloon,
  takeSteps,
  walkStep,
  type Body,
  type Rect,
  type Surface,
  type View,
} from "./physics.ts";

interface PageSurface extends Surface {
  el: HTMLElement;
}

/** Texto, links, botões, campos e imagens de projeto: o corpo não fica por cima. */
const ZONES =
  "a,button,input,textarea,label,h1,h2,h3,h4,p,dt,dd,li,small,span,b,[data-sw~=t],svg[role=img],.pf-project img";
/** Blocos da página. Fora da tela, nada dentro deles é medido. */
const BLOCKS = "main > *, .foot, #navMenu";
const PARTS = "article";
const FIELD = "input,textarea,select,[contenteditable=true]";
const WRAPPER = "li,p,span,dt,dd,h1,h2,h3,h4";
const TEXT = "h1,h2,h3,h4,p,dt,dd,li,small,span,b,[data-sw~=t]";
const FORM = ".contact-form";
const FORM_FIELD = `${FORM} :is(input:not([name=company]),textarea)`;
/** Estados com os pés em um piso: acompanham a superfície. */
const GROUNDED = new Set<MascotState>(["idle", "walk", "land", "watch", "point", "wave", "talk", "sleep", "carry", "celebrate", "sad"]);
/** Estados em que o corpo aceita clique. No ar ou no envio, tudo passa por ele. */
const POKABLE = new Set<MascotState>(["idle", "walk", "talk", "wave", "point", "sleep"]);
/** Gestos curtos por cima de um estado: qualquer mudança de estado encerra. */
const GESTURE_CLASS = {
  lantern: "has-lantern",
  shades: "has-shades",
  look: "is-looking",
  dizzy: "is-dizzy",
  rest: "is-sitting is-swinging",
} as const;
type Gesture = keyof typeof GESTURE_CLASS;

type Store = "localStorage" | "sessionStorage";
/** Usada quando o navegador bloqueia o armazenamento: vale só enquanto a página está aberta. */
const memory = new Map<string, string>();
function recall(store: Store, key: string): string | null {
  try {
    return window[store].getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}
function remember(store: Store, key: string, value: string) {
  try {
    window[store].setItem(key, value);
  } catch {
    memory.set(key, value);
  }
}
/** Estados que precisam do loop. As outras poses são animadas só em CSS. */
const MOVING = new Set<MascotState>(["walk", "jump", "fall", "glide", "land", "deliver"]);
/** Poses com fim marcado. */
const POSE_MS: Partial<Record<MascotState, number>> = {
  point: CONFIG.pointMs,
  sad: CONFIG.sadMs,
  celebrate: CONFIG.cheerMs,
  wave: CONFIG.waveMs,
  talk: CONFIG.talkMs,
};
const CONFETTI = Array.from({ length: 12 }, (_, i) => {
  const angle = (Math.PI * (i + 0.5)) / 12;
  const reach = 34 + (i % 3) * 12;
  return {
    "--cx": `${Math.round(Math.cos(angle) * reach)}px`,
    "--cy": `${Math.round(24 - Math.sin(angle) * reach)}px`,
    "--cr": `${(i % 2 ? 1 : -1) * (120 + i * 20)}deg`,
  } as CSSProperties;
});
const STATE_CLASS: Partial<Record<MascotState, string>> = {
  idle: "is-idle",
  walk: "is-walking",
  jump: "is-jumping",
  fall: "is-jumping",
  glide: "is-gliding",
  land: "is-landing",
  watch: "is-watching",
  point: "is-pointing",
  carry: "is-mailing is-tapping",
  deliver: "is-mailing",
  celebrate: "is-cheering",
  sad: "is-sad",
  wave: "is-waving",
  sleep: "is-sleeping",
};

export function Mascot() {
  const elRef = useRef<HTMLDivElement>(null);
  const balloonRef = useRef<HTMLDivElement>(null);
  const hitRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const small = useMedia("(max-width: 767.98px)");
  /** Sem andar nem planar: fica em um canto livre e só troca de lugar com opacidade. */
  const still = reduced || small;

  useEffect(() => {
    const el = elRef.current;
    const balloon = balloonRef.current;
    const words = balloon?.querySelector("span");
    const link = balloon?.querySelector("a");
    const hit = hitRef.current;
    const sp = el?.querySelector<SVGSVGElement>(".pf-sprite");
    const nav = document.getElementById("nav");
    if (!el || !balloon || !words || !link || !hit || !sp || !nav) return;

    const stage = document.getElementById("stage");
    const stageWrap = document.getElementById("stageWrap");
    const me = document.getElementById("me");
    const replay = document.getElementById("replay");
    const plat = stage?.querySelector<HTMLElement>(".plat") ?? null;

    let alive = true;
    let state: MascotState = "idle";
    let body: Body = { x: 40, y: 0, vx: 0, vy: 0 };
    let face: 1 | -1 = 1;
    /** Piso atual ou destino da queda. null = borda inferior da tela. */
    let floor: HTMLElement | null = null;
    let goalX = 0;
    let onArrive: (() => void) | null = null;
    let speed: number = CONFIG.walkSpeed;
    let away = true;

    let size = { w: CONFIG.width as number, h: CONFIG.height as number };
    let view: View = { w: 0, h: 0, top: 0 };
    let zones: Rect[] = [];
    /** Textos dentro de ilustrações: ele pode ficar perto, mas o balão não os cobre. */
    let drawn: Rect[] = [];

    let raf = 0;
    let last = 0;
    let acc = 0;
    let landedAt = 0;
    let glideAt = 0;
    let scrolling = false;
    let scrollDir = 1;
    let lastY = scrollY;
    let lastScrollAt = 0;
    let zonesAt = 0;
    let zonesY = -1;
    let jumpT = 0;
    let chuteT = 0;
    let wheelAt = -Infinity;
    const limbs = [...sp.querySelectorAll<SVGGElement>(".limb")];
    /** Pose de antes da troca de estado, até o próximo desenho. */
    let poses: string[] | null = null;
    let followUntil = 0;
    let strollT = 0;
    let layoutT = 0;

    let stageVisible = false;
    let built = false;
    let buildId = 0;
    /** Maior altura visível com esta largura: menos que isso, com um campo em foco, é o teclado virtual. */
    let tallest = { w: 0, h: 0 };
    let keyboard = false;

    /** Situação do envio que ele ainda não mostrou por inteiro. */
    let job: "pending" | "sent" | "failed" | null = null;
    /** Campo com erro para onde apontar. */
    let target: ContactField | null = null;
    let flight: { ms: number; from: { x: number; y: number }; back: boolean } | null = null;
    /** Posição do balão em relação aos pés; null = fechado. */
    let speech: { dx: number; dy: number } | null = null;
    let poseT = 0;
    let slowT = 0;
    let speechT = 0;

    let gesture: Gesture | null = null;
    let gestureT = 0;
    /** Card sob o mouse. */
    let hovered: Element | null = null;
    let eyesBusy = false;
    let lastClick: SpeechKey | null = null;
    let clicks: number[] = [];
    let lastActive = performance.now();
    let greetT = 0;
    let sleepT = 0;
    let changeT = 0;
    let lang = document.documentElement.lang;
    let theme = document.documentElement.dataset.theme;
    let debug: ReturnType<typeof import("./mascot-debug.ts").createMascotDebug> | null = null;

    /* ---------- leitura da página ---------- */

    function measure() {
      const scale = innerWidth < 768 ? 0.75 : innerWidth < 1024 ? 0.88 : 1;
      size = { w: CONFIG.width * scale, h: CONFIG.height * scale };
      view = {
        w: document.documentElement.clientWidth,
        h: innerHeight - (parseFloat(getComputedStyle(el!).getPropertyValue("--safe-b")) || 0),
        top: nav!.getBoundingClientRect().bottom,
      };
      const seen = visualViewport ? visualViewport.height * visualViewport.scale : innerHeight;
      tallest = { w: innerWidth, h: tallest.w === innerWidth ? Math.max(tallest.h, seen) : seen };
      keyboard = tallest.h - seen > CONFIG.keyboardMin && !!document.activeElement?.matches(FIELD);
      if (keyboard && visualViewport) view.h = Math.min(view.h, visualViewport.offsetTop + visualViewport.height);
      sp!.style.width = `${size.w}px`;
      sp!.style.height = `${size.h}px`;
      sp!.style.setProperty("--step", `${Math.round(CONFIG.stepSwingMs * scale)}ms`);
    }

    const surfaceOf = (node: HTMLElement): PageSurface => {
      const r = node.getBoundingClientRect();
      return { el: node, l: r.left, r: r.right, t: r.top };
    };

    /** Na pilha de projetos só o card da frente é piso: coberto pelo seguinte, deixa de valer. */
    function isFront(node: HTMLElement): boolean {
      if (!node.classList.contains("stack__card")) return true;
      const after = node.parentElement?.querySelectorAll<HTMLElement>(".stack__card") ?? [];
      const following = after[[...after].indexOf(node) + 1];
      return !following || following.getBoundingClientRect().top >= node.getBoundingClientRect().bottom;
    }

    const readSurfaces = () =>
      [...document.querySelectorAll<HTMLElement>("[data-mascot-surface]")].filter(isFront).map(surfaceOf);

    /** `reuse` aproveita a leitura feita há instantes, se a página não rolou desde então. */
    function readZones(reuse = false) {
      if (reuse && zonesY === scrollY && performance.now() - zonesAt < CONFIG.zoneCheckMs) return;
      zonesY = scrollY;
      zonesAt = performance.now();
      zones = [];
      drawn = [];
      const range = document.createRange();
      const offscreen = (r: DOMRect) => !r.width || r.bottom <= 0 || r.top >= view.h;
      const nodes: HTMLElement[] = [];
      for (const block of document.querySelectorAll<HTMLElement>(BLOCKS)) {
        if (offscreen(block.getBoundingClientRect())) continue;
        const hidden = new Set([...block.querySelectorAll(PARTS)].filter((part) => offscreen(part.getBoundingClientRect())));
        if (block.matches(ZONES)) nodes.push(block);
        for (const node of block.querySelectorAll<HTMLElement>(ZONES))
          if (!hidden.size || !hidden.has(node.closest(PARTS)!)) nodes.push(node);
      }
      for (const node of nodes) {
        const outer = node.getBoundingClientRect();
        if (offscreen(outer)) continue;
        // sem texto próprio e só com filhos que já entram na lista: medir os filhos basta
        if (node.matches(WRAPPER) && node.firstElementChild && [...node.childNodes].every((c) => (c instanceof Element ? c.matches(ZONES) : !c.textContent!.trim()))) continue;
        if (node.closest(".sr-only")) continue;
        let r = outer;
        if (node.matches(TEXT)) {
          range.selectNodeContents(node);
          r = range.getBoundingClientRect();
        }
        const list = node.closest("[aria-hidden=true], #stage") ? drawn : zones;
        list.push({ l: r.left, r: r.right, t: r.top, b: r.bottom });
      }
    }

    /** Altura atual do piso, ou null se ele deixou de valer. */
    function floorY(): number | null {
      if (!floor) return view.h;
      const s = surfaceOf(floor);
      return isFront(floor) && isStandable(s, view, size) ? s.t : null;
    }

    const spansHere = (y: number) => {
      const s = floor && surfaceOf(floor);
      return freeSpans(Math.max(0, s ? s.l : 0), Math.min(view.w, s ? s.r : view.w), y, size, zones);
    };

    /* ---------- estado ---------- */

    function send(event: MascotEvent) {
      const to = next(state, event);
      if (to === state) return;
      endGesture();
      window.clearTimeout(jumpT);
      if (!reduced && !away) poses ??= limbs.map((limb) => getComputedStyle(limb).transform);
      const from = STATE_CLASS[state];
      if (from) sp!.classList.remove(...from.split(" "));
      sp!.classList.remove("is-running", "is-sitting", "is-gliding");
      state = to;
      const cls = STATE_CLASS[state];
      if (cls) sp!.classList.add(...cls.split(" "));
      if (reduced && !away) el!.animate([{ opacity: 0 }, { opacity: 1 }], CONFIG.fadeMs);
      el!.dataset.mascotState = state;
      if (state !== "glide") sp!.style.rotate = "";
      if (state === "glide") glideAt = performance.now();
      if (state === "land") landedAt = performance.now();
      if (state !== "walk") body.vx = state === "fall" ? body.vx : 0;
      if (state !== "walk") onArrive = null;
      if (state !== "watch" && state !== "point") delete el!.dataset.mascotTarget;
      if (state === "glide" || isSending(state)) target = null;
      window.clearTimeout(poseT);
      const ms = POSE_MS[state];
      if (ms) poseT = window.setTimeout(endPose, ms);
      if (state !== "idle") hush();
      if (state === "deliver") takeOff();
      if (state === "celebrate") say("sent");
      if (state === "sad") say("failed");
      updateHit();
      wake();
    }

    function endPose() {
      target = null;
      if (state === "talk") hush();
      send({ type: "poseDone" });
      settle();
    }

    function show(visible: boolean) {
      if (!visible) hush();
      if (away === !visible) return;
      away = !visible;
      el!.classList.toggle("is-gone", away);
      updateHit();
    }

    /** Área de clique: 44 px quando não invade nada; senão, só o corpo. */
    function updateHit() {
      const w = Math.max(size.w, CONFIG.hitArea);
      const h = Math.max(size.h, CONFIG.hitArea);
      const free = !zones.some((z) => z.l < body.x + w / 2 && z.r > body.x - w / 2 && z.t < body.y && z.b > body.y - h);
      hit!.style.width = `${free ? w : size.w}px`;
      hit!.style.height = `${free ? h : size.h}px`;
      el!.classList.toggle("is-pokable", !away && !scrolling && POKABLE.has(state));
    }

    /** Sem lugar agora: some até a página parar em outro ponto. */
    function vanish() {
      floor = null;
      show(false);
      send({ type: "noFloor" });
    }

    /**
     * Troca de lugar só com opacidade: canto livre quando ele fica parado, chão mais próximo
     * durante o envio. Com a página rolando só some; volta quando ela para.
     */
    function place() {
      let x: number | null = null;
      let y = view.h;
      let on: HTMLElement | null = null;
      if (!scrolling && still) x = pickCorner(away ? null : body.x, view, size, zones);
      else if (!scrolling) {
        const spot = pickSpot(readSurfaces(), body.x, view, size, zones);
        if (spot) ({ x, y } = spot);
        on = spot?.surface?.el ?? null;
      }
      if (x === null) return vanish();
      const moved = !away && (x !== body.x || Math.abs(y - body.y) > 2);
      floor = on;
      body = { x, y, vx: 0, vy: 0 };
      if (still && state !== "watch" && state !== "point") face = x > view.w / 2 ? -1 : 1;
      if (moved) el!.animate([{ opacity: 0 }, { opacity: 1 }], CONFIG.fadeMs);
      send({ type: "buildEnd" });
      draw(performance.now());
      show(true);
    }

    /** Escolhe o novo chão e cai nele. Longe demais, recomeça 160 px acima: nunca cai a página inteira. */
    function dropTo(target?: { el: HTMLElement | null; x: number }) {
      if (state === "hidden") return;
      if (keyboard && !isSending(state)) return vanish();
      if (still || isSending(state)) return place();
      let x: number;
      let y: number;
      if (target) {
        floor = target.el;
        x = target.x;
        y = target.el ? surfaceOf(target.el).t : view.h;
      } else {
        const spot = pickSpot(readSurfaces(), body.x, view, size, zones);
        if (!spot) return vanish();
        floor = spot.surface?.el ?? null;
        ({ x, y } = spot);
      }
      const near = !away && body.y <= y && y - body.y <= CONFIG.dropHeight && Math.abs(body.x - x) < 2;
      body = near ? { ...body, vx: 0, vy: Math.max(0, body.vy) } : { x, y: Math.max(y - CONFIG.dropHeight, view.top + size.h), vx: 0, vy: 0 };
      if (!near) el!.animate([{ opacity: 0 }, { opacity: 1 }], CONFIG.fadeMs);
      show(true);
      send({ type: "floorLost" });
      // já estava em queda: o estado não muda, só o destino
      wake();
    }

    /** Parado e com a página quieta: confere o lugar, monta a pirâmide ou dá uma volta. */
    function settle(reuse = false): void {
      if (state !== "idle" || !alive) return;
      if (job) return report();
      if (scrolling) return;
      measure();
      readZones(reuse);
      if (attend()) return;
      const work = workSpot();
      if (work) {
        const pyramid = getPyramid();
        if (pyramid && (still || (floor === work.el && !away))) {
          if (still && away) place();
          return sayOnce("skills", CONFIG.askMs) ? undefined : startBuild(pyramid.play);
        }
        return dropTo(work);
      }
      const y = away || keyboard ? null : floorY();
      if (still) {
        dropTo();
        arrive();
        return;
      }
      if (y === null) return dropTo();
      const x = nearestX(spansHere(y), body.x);
      if (x === null || Math.abs(x - body.x) > CONFIG.fleeMax) return dropTo();
      if (Math.abs(x - body.x) > 0.5) return walkTo(x, undefined, true);
      window.clearTimeout(strollT);
      updateHit();
      if (arrive() || gesture) return;
      if (floor?.matches(".foot")) return makeGesture("rest", CONFIG.restMs, stroll);
      strollT = window.setTimeout(stroll, CONFIG.strollMinMs + Math.random() * (CONFIG.strollMaxMs - CONFIG.strollMinMs));
    }

    function walkTo(x: number, then?: () => void, run = false) {
      goalX = x;
      speed = run ? CONFIG.runSpeed : CONFIG.walkSpeed;
      send({ type: "walk" });
      if (state === "walk") onArrive = then ?? null;
      sp!.classList.toggle("is-running", run && state === "walk");
    }

    /* ---------- fala ---------- */

    function hush() {
      window.clearTimeout(speechT);
      speech = null;
      balloon!.classList.remove("is-open");
    }

    /** Só abre se couber na tela sem cobrir nada; o aviso que vale é sempre o do formulário. */
    function say(key: SpeechKey, high = state === "carry" || state === "celebrate"): boolean {
      hush();
      if (away) return false;
      const text = SPEECH[key][document.documentElement.lang.startsWith("en") ? "en" : "pt"];
      const linked = LINKED.has(key);
      words!.textContent = linked ? "" : text;
      link!.textContent = linked ? text : "";
      const box = { w: balloon!.offsetWidth, h: balloon!.offsetHeight };
      readZones(true);
      // a carta e os pulos passam da cabeça: o balão sobe junto
      const tall = high ? { ...size, h: size.h * 1.45 } : size;
      const at = placeBalloon(body, tall, box, view, [...zones, ...drawn]);
      if (!at) return false;
      speech = { dx: at.x - body.x, dy: at.y - body.y };
      balloon!.classList.add("is-open");
      speechT = window.setTimeout(hush, CONFIG.talkMs);
      draw(performance.now());
      return true;
    }

    /** Fechado pela pessoa: ele também para de falar. */
    function dismiss() {
      hush();
      if (state === "talk" && gesture !== "dizzy") endPose();
    }

    /* ---------- personalidade ---------- */

    function endGesture() {
      window.clearTimeout(gestureT);
      if (!gesture) return;
      sp!.classList.remove(...GESTURE_CLASS[gesture].split(" "));
      gesture = null;
      delete el!.dataset.mascotPose;
    }

    function makeGesture(name: Gesture, ms?: number, then: () => void = () => settle()) {
      endGesture();
      window.clearTimeout(strollT);
      gesture = name;
      sp!.classList.add(...GESTURE_CLASS[name].split(" "));
      el!.dataset.mascotPose = name;
      if (reduced) el!.animate([{ opacity: 0 }, { opacity: 1 }], CONFIG.fadeMs);
      if (ms)
        gestureT = window.setTimeout(() => {
          endGesture();
          then();
        }, ms);
    }

    /** Quieto e com a pessoa sem digitar, selecionar nem rolar: pode reagir por conta própria. */
    const calm = () =>
      (state === "idle" || state === "walk") &&
      !away &&
      !scrolling &&
      !keyboard &&
      !activeField() &&
      (getSelection()?.isCollapsed ?? true);

    /** Para onde está, sem começar outra coisa. */
    function halt() {
      send({ type: "arrived" });
      window.clearTimeout(strollT);
    }

    const spokeLately = () => Date.now() - Number(recall("sessionStorage", "pf-said-at") ?? 0) < CONFIG.speechGapMs;

    function talk(key: SpeechKey, event: "talk" | "poke", ms: number = CONFIG.talkMs): boolean {
      halt();
      // sem lugar para o balão: a fala automática nem começa; o clique vira só um pulo
      const open = say(key, event === "poke");
      if (!open && event === "talk") return false;
      send({ type: event });
      if (state !== "talk") return false;
      if (open) say(key, event === "poke");
      window.clearTimeout(poseT);
      poseT = window.setTimeout(endPose, open ? ms : CONFIG.hopMs);
      return true;
    }

    /** Fala automática: uma por seção em cada visita, com intervalo mínimo entre elas. */
    function sayOnce(key: SpeechKey, ms?: number): boolean {
      if (!calm() || recall("sessionStorage", `pf-said-${key}`) || spokeLately()) return false;
      if (!talk(key, "talk", ms)) return false;
      remember("sessionStorage", `pf-said-${key}`, "1");
      remember("sessionStorage", "pf-said-at", String(Date.now()));
      return true;
    }

    /** Chegou em uma seção: aponta o primeiro projeto, ou oferece ajuda no contato. */
    function arrive(): boolean {
      if (small || !calm() || speech) return false;
      const middle = view.h / 2;
      const inside = (id: string) => {
        const r = document.getElementById(id)?.getBoundingClientRect();
        return !!r && r.top <= middle && r.bottom >= middle;
      };
      if (inside("contato")) return sayOnce("contact");
      const card = document.querySelector<HTMLElement>("#projetos .stack__card");
      if (!card || !inside("projetos") || recall("sessionStorage", "pf-pointed")) return false;
      const r = card.getBoundingClientRect();
      if (r.top > view.h - size.h || r.bottom < view.top || !isFront(card)) return false;
      halt();
      send({ type: "point" });
      if (state !== "point") return false;
      remember("sessionStorage", "pf-pointed", "1");
      aim(card);
      if (!spokeLately() && say("projects")) remember("sessionStorage", "pf-said-at", String(Date.now()));
      return true;
    }

    /** Primeira visita: acena e convida. Em outra visita, só um aceno. Ao recarregar, nada. */
    function greet() {
      if (small || recall("sessionStorage", "pf-visit")) return;
      if (["fall", "land", "jump"].includes(state)) {
        greetT = window.setTimeout(greet, CONFIG.landMs); // ainda pousando: cumprimenta em seguida
        return;
      }
      if (!calm()) return;
      halt();
      send({ type: "wave" });
      if (state !== "wave") return;
      remember("sessionStorage", "pf-visit", "1");
      // sem lugar livre para o balão, a saudação fica para a próxima visita
      if (recall("localStorage", "pf-met") || !say("hello")) return;
      remember("localStorage", "pf-met", "1");
      remember("sessionStorage", "pf-said-at", String(Date.now()));
    }

    /** Clique nele: pula e fala. Cinco seguidos e fica tonto. */
    function poke() {
      if (gesture === "dizzy") return;
      const now = performance.now();
      clicks = [...clicks.filter((t) => now - t < CONFIG.dizzyWindowMs), now];
      if (clicks.length >= CONFIG.dizzyClicks) {
        clicks = [];
        if (!talk("dizzy", "poke", CONFIG.dizzyMs)) return;
        window.clearTimeout(poseT);
        poseT = window.setTimeout(endPose, CONFIG.dizzyMs);
        makeGesture("dizzy");
        return;
      }
      lastClick = pickClick(lastClick, Math.random());
      if (!talk(lastClick, "poke") || reduced) return;
      sp!.animate(
        [
          { translate: "0 0", scale: "1.08 .9" },
          { translate: "0 -38%", scale: ".95 1.05", offset: 0.45 },
          { translate: "0 0", scale: "1.08 .9", offset: 0.9 },
          { translate: "0 0", scale: "1 1" },
        ],
        { duration: CONFIG.hopMs, easing: "ease-out" },
      );
    }

    /** Vira só a cabeça para um elemento. */
    function look(at: Element, ms?: number) {
      if (state !== "idle" || away || small || (gesture && gesture !== "look")) return;
      const r = at.getBoundingClientRect();
      const dx = r.left + r.width / 2 - body.x;
      const dy = r.top + r.height / 2 - (body.y - size.h * 0.7);
      const tilt = Math.max(-18, Math.min(18, (Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI));
      sp!.style.setProperty("--turn", dx * face < 0 ? "-1" : "1");
      sp!.style.setProperty("--tilt", `${Math.round(tilt)}deg`);
      makeGesture("look", ms);
    }

    /** Tema e idioma: reage depois do clique, para o próprio clique não fechar o balão. */
    function onChange() {
      onLayout();
      window.clearTimeout(changeT);
      changeT = window.setTimeout(() => {
        const root = document.documentElement;
        const newLang = root.lang !== lang;
        const newTheme = root.dataset.theme !== theme;
        lang = root.lang;
        theme = root.dataset.theme;
        if (small || (!newLang && !newTheme)) return;
        if (newLang) hush();
        if (newLang && state === "wave") send({ type: "poseDone" });
        if (!calm()) return;
        halt();
        if (newLang) {
          send({ type: "wave" });
          if (state === "wave") say("click1");
        } else makeGesture(theme === "light" ? "shades" : "lantern", CONFIG.gestureMs);
      }, CONFIG.stepMs);
    }

    /** Qualquer interação acorda e recomeça a contagem do sono. */
    function active() {
      lastActive = performance.now();
      if (state !== "sleep") return;
      send({ type: "wake" });
      waitSleep();
      settle();
    }

    /** Um só timer: quando vence, desconta o que a pessoa mexeu nesse meio-tempo. */
    function waitSleep(ms: number = CONFIG.sleepMs) {
      window.clearTimeout(sleepT);
      sleepT = window.setTimeout(() => {
        const left = CONFIG.sleepMs - (performance.now() - lastActive);
        if (left > 1) return waitSleep(left);
        if (state === "walk") halt();
        send({ type: "sleep" });
        if (state !== "sleep") waitSleep(CONFIG.gestureMs); // ocupado: tenta de novo daqui a pouco
      }, ms);
    }

    function onPointerMove(event: PointerEvent) {
      active();
      if (event.pointerType !== "mouse" || state === "hidden") return;
      const dx = event.clientX - body.x;
      const dy = event.clientY - (body.y - size.h * 0.7);
      const far = Math.hypot(dx, dy);
      const near = !away && far < CONFIG.eyeReach;
      if (near || eyesBusy) {
        eyesBusy = near;
        sp!.style.setProperty("--ex", near ? `${((dx * face) / (far || 1)).toFixed(2)}px` : "0px");
        sp!.style.setProperty("--ey", near ? `${(dy / (far || 1)).toFixed(2)}px` : "0px");
      }
      const card = (event.target as Element).closest?.("[data-mascot-surface=card]") ?? null;
      if (card === hovered) return;
      hovered = card;
      if (card) look(card, CONFIG.gestureMs);
      else if (gesture === "look") {
        endGesture();
        settle();
      }
    }

    /** A página mexeu: o balão continua sem cobrir nada? */
    function checkSpeech() {
      if (!speech) return;
      const l = body.x + speech.dx;
      const t = body.y + speech.dy;
      const r = l + balloon!.offsetWidth;
      const b = t + balloon!.offsetHeight;
      if (t < view.top || b > view.h || [...zones, ...drawn].some((z) => z.l < r && z.r > l && z.t < b && z.b > t)) hush();
    }

    /* ---------- formulário de contato ---------- */

    const activeField = () => document.activeElement?.closest<HTMLElement>(FORM_FIELD) ?? null;

    /** Pessoa em um campo, ou campo com erro: vai até o formulário e olha ou aponta. */
    function attend(): boolean {
      const field = target ? document.querySelector<HTMLElement>(`${FORM} [name=${target}]`) : activeField();
      if (!field || (small && !target)) return false;
      let sit = false;
      if (!still) {
        const form = field.closest<HTMLElement>(FORM)!;
        const s = surfaceOf(form);
        const spans = isStandable(s, view, size) ? freeSpans(Math.max(0, s.l), Math.min(view.w, s.r), s.t, size, zones) : [];
        const x = nearestX(spans, field.getBoundingClientRect().left + size.w);
        if (x !== null) {
          if (floor !== form || away) {
            dropTo({ el: form, x: nearestX(spans, body.x)! });
            return true;
          }
          if (Math.abs(x - body.x) > 0.5) {
            walkTo(x, undefined, true);
            return true;
          }
          sit = true;
        }
      }
      if (away || !sit) {
        // sem lugar no formulário: reage de onde está, se ali estiver livre
        const y = away ? null : floorY();
        if (y === null || nearestX(spansHere(y), body.x) !== body.x) return false;
      }
      send({ type: target ? "point" : "watch" });
      if (state !== "watch" && state !== "point") return false;
      if (state === "watch") sp!.classList.toggle("is-sitting", sit);
      aim(field);
      return true;
    }

    function aim(field: HTMLElement) {
      const r = field.getBoundingClientRect();
      const dx = r.left + r.width / 2 - body.x;
      const dy = r.top + r.height / 2 - (body.y - size.h / 2);
      face = dx < 0 ? -1 : 1;
      sp!.style.setProperty("--aim", `${Math.round((-Math.atan2(Math.abs(dx), dy) * 180) / Math.PI)}deg`);
      el!.dataset.mascotTarget = field.getAttribute("name") ?? "card";
      draw(performance.now());
    }

    /** Interrompe o que tem prioridade menor que o formulário e vai para lá. */
    function turnToForm() {
      if (scrolling || state === "hidden" || isSending(state)) return;
      if (state === "build") {
        endBuild();
        send({ type: "buildEnd" });
      }
      send({ type: "arrived" });
      if (state === "wave" || state === "talk" || (state === "point" && !target)) send({ type: "poseDone" });
      if (!["idle", "watch", "point"].includes(state)) return; // no ar: vai quando pousar
      measure();
      readZones();
      if (keyboard) return;
      if (state === "watch" && floor?.matches(FORM) && !target) {
        const field = activeField();
        if (field) aim(field);
        return;
      }
      if (state !== "idle") send({ type: state === "watch" ? "blur" : "poseDone" });
      if (!attend()) settle();
    }

    /** Mostra o envio: segura a carta e, com a resposta, entrega ou volta triste. No ar, espera pousar. */
    function report() {
      if (!job) return;
      if (state === "build") endBuild();
      send({ type: "send" });
      if (state !== "carry") return;
      if (away) {
        measure();
        readZones();
        place();
      }
      if (job === "pending") return;
      const type = job;
      job = null;
      send({ type });
    }

    function onContact(event: ContactEvent) {
      if (state === "hidden") return;
      if (event.type === "invalid") {
        target = event.field;
        return turnToForm();
      }
      job = event.type;
      window.clearTimeout(slowT);
      if (event.type === "pending")
        slowT = window.setTimeout(() => {
          if (state === "carry") say("slow");
        }, CONFIG.slowMs);
      report();
    }

    function takeOff() {
      if (still || away) {
        // sem voo: só troca de pose
        poseT = window.setTimeout(() => send({ type: "delivered" }), CONFIG.landMs);
        return;
      }
      flight = { ms: 0, from: { x: body.x, y: body.y }, back: false };
    }

    /** Um passo do voo: sai por um lado com a carta e volta pelo outro, de paraquedas. */
    function fly() {
      if (!flight) return;
      flight.ms += CONFIG.stepMs;
      const top = view.top + size.h * 1.5; // abaixo do menu, com a carta na mão
      if (!flight.back) {
        const k = Math.min(1, flight.ms / CONFIG.flyMs);
        const out = { x: face > 0 ? view.w + size.w : -size.w, y: Math.max(Math.min(top, flight.from.y), flight.from.y - CONFIG.dropHeight) };
        body = { ...body, ...arc(flight.from, out, k * k, Math.min(top, flight.from.y)) };
        if (k < 1) return;
        const from = { x: face > 0 ? -size.w : view.w + size.w, y: Math.max(view.top + size.h, view.h / 2) };
        readZones();
        const spot = pickSpot(readSurfaces(), flight.from.x, view, size, zones);
        flight = { ms: 0, from, back: true };
        floor = spot?.surface?.el ?? null;
        goalX = spot?.x ?? flight.from.x;
        if (!spot) show(false);
        sp!.classList.remove("is-mailing");
        sp!.classList.add("is-gliding");
        return;
      }
      const k = Math.min(1, flight.ms / CONFIG.returnMs);
      const y = floorY();
      body = { ...body, ...arc(flight.from, { x: goalX, y: y ?? view.h }, 1 - (1 - k) ** 2, top) };
      if (k < 1) return;
      flight = null;
      if (y === null) place();
      send({ type: "delivered" });
    }

    /** O trecho livre mais largo da tela, se der para passear nele. */
    function widest(): { el: HTMLElement | null; x: number } | null {
      const floors: Array<Surface & { el: HTMLElement | null }> = readSurfaces().filter((s) => isStandable(s, view, size));
      floors.push({ el: null, l: 0, r: view.w, t: view.h });
      let best: { el: HTMLElement | null; x: number } | null = null;
      let room = size.w * 4;
      for (const s of floors)
        for (const [a, b] of freeSpans(Math.max(0, s.l), Math.min(view.w, s.r), s.t, size, zones))
          if (b - a > room) {
            room = b - a;
            best = { el: s.el, x: Math.max(a, Math.min(b, body.x)) };
          }
      return best;
    }

    /** Uma volta curta, ou um pulo para a superfície vizinha. Descansa um pouco e sai de novo, até dormir. */
    function stroll() {
      if (state !== "idle" || scrolling || !alive || away) return;
      if (speech || gesture) return settle(); // falando ou olhando: tenta depois
      const y = floorY();
      if (y === null) return dropTo();
      const span = spansHere(y).find(([a, b]) => body.x >= a - 1 && body.x <= b + 1);
      if (!span) return settle();

      const here = floor && surfaceOf(floor);
      const jumps = here
        ? readSurfaces().flatMap((s) => {
            const gap = Math.max(s.l - here.r, here.l - s.r);
            const rise = y - s.t;
            if (s.el === floor || gap < 0 || gap > CONFIG.jumpReach || !isStandable(s, view, size)) return [];
            if (rise > CONFIG.jumpHeight - CONFIG.jumpClearance || rise < -CONFIG.jumpHeight) return [];
            const x = nearestX(freeSpans(s.l, s.r, s.t, size, zones), body.x);
            const from = nearestX([span], s.l > here.l ? here.r : here.l);
            return x === null || from === null || Math.abs(x - from) > CONFIG.jumpReach ? [] : [{ s, x, from }];
          })
        : [];
      const room = Math.min(CONFIG.strollMax, span[1] - span[0]);
      if (jumps.length && (room < size.w || Math.random() < 0.5)) {
        const { s, x, from } = jumps[Math.floor(Math.random() * jumps.length)];
        return walkTo(from, () => {
          face = x >= body.x ? 1 : -1;
          draw(performance.now());
          sp!.animate([{ scale: "1 1" }, { scale: "1.06 .9" }], CONFIG.crouchMs);
          jumpT = window.setTimeout(() => {
            if (state !== "idle" || scrolling) return settle();
            floor = s.el;
            body = launch(body, { x, y: surfaceOf(s.el).t });
            const { vx } = body;
            send({ type: "jump" });
            body.vx = vx;
          }, CONFIG.crouchMs);
        });
      }
      if (room < size.w * 2) {
        const wide = widest();
        if (wide) return dropTo(wide);
      }
      if (room < size.w / 2) return;
      const step = (Math.random() < 0.5 ? -1 : 1) * room * (0.4 + Math.random() * 0.6);
      const inside = (v: number) => Math.max(span[0], Math.min(span[1], v));
      const x = Math.abs(inside(body.x + step) - body.x) > size.w / 2 ? inside(body.x + step) : inside(body.x - step);
      walkTo(x);
    }

    /* ---------- pirâmide de Skills ---------- */

    const stagePoint = (x: number, y: number) => {
      const r = stage!.getBoundingClientRect();
      const k = r.width / 600;
      return { x: r.left + x * k, y: r.top + y * k };
    };

    /** Plataforma onde a montagem começa, quando a pirâmide está à vista e ainda não foi montada. */
    function workSpot(): { el: HTMLElement; x: number } | null {
      if (!stageVisible || built || keyboard || !plat || !getPyramid()) return null;
      const top = surfaceOf(plat).t;
      if (top - size.h < view.top || top > view.h) return null;
      return { el: plat, x: stagePoint(130, 96).x };
    }

    function startBuild(play: () => Promise<StagePose>) {
      send({ type: "build" });
      if (state !== "build") return;
      built = true;
      const id = ++buildId;
      // o boneco do palco é compensado para ficar do mesmo tamanho na troca
      const k = stage!.getBoundingClientRect().width / 600;
      me?.style.setProperty("--f", (size.w / CONFIG.width / k).toFixed(3));
      el!.classList.add("is-hidden"); // o boneco do palco assume, no mesmo lugar
      void play().then((pose) => {
        if (!alive || state !== "build" || id !== buildId) return;
        const p = stagePoint(pose.x, pose.y);
        body = { x: p.x, y: p.y, vx: 0, vy: 0 };
        face = pose.face;
        floor =
          [...stage!.querySelectorAll<HTMLElement>(".plat")].find((s) => {
            const r = s.getBoundingClientRect();
            return p.x >= r.left - 4 && p.x <= r.right + 4;
          }) ?? null;
        el!.classList.remove("is-hidden");
        send({ type: "buildEnd" });
        settle();
      });
    }

    /** Interrompida no meio: a pirâmide fica pronta e o boneco do palco sai. */
    function endBuild() {
      buildId++;
      getPyramid()?.finish();
      el!.classList.remove("is-hidden");
    }

    function leaveBuild() {
      if (state !== "build") return;
      endBuild();
      readZones();
      floor = null;
      body = { ...body, y: Infinity };
      dropTo();
    }

    /* ---------- loop ---------- */

    function step() {
      if (state === "walk") {
        const result = walkStep(body, goalX, speed);
        if (Math.abs(result.body.vx) > 1) face = result.body.vx > 0 ? 1 : -1;
        body = result.body;
        if (result.arrived) {
          const then = onArrive;
          send({ type: "arrived" });
          if (then) then();
          else settle();
        }
      } else if (state === "jump" || state === "fall") {
        const y = floorY();
        if (y === null) return dropTo();
        const result = airStep(body, y);
        body = result.body;
        if (body.vy >= 0) send({ type: "apex" });
        if (result.landed) send({ type: "landed" });
      } else if (state === "deliver") {
        fly();
      } else if (state === "glide") {
        // plana perto do chão, na margem mais próxima, para pousar logo que a rolagem parar
        const k = Math.min(1, (CONFIG.glideFollow * CONFIG.stepMs) / 1000);
        const margin = size.w * CONFIG.chuteMargin;
        const side = body.x < view.w / 2 ? margin : view.w - margin;
        body.x += (side - body.x) * k;
        body.y += (view.h - CONFIG.dropHeight - body.y) * k;
      }
    }

    /** Parte da pose em que estava, sem salto. Uma vez por quadro; os braços chegam depois do corpo. */
    function blend() {
      const from = poses;
      poses = null;
      if (!from) return;
      limbs.forEach((limb, i) =>
        limb.animate([{ transform: from[i] }, {}], {
          duration: limb.classList.contains("arm") ? CONFIG.trailMs : CONFIG.blendMs,
          easing: "ease-out",
        }),
      );
    }

    function draw(now: number) {
      blend();
      el!.style.transform = `translate(${body.x - size.w / 2}px, ${body.y - size.h}px)`;
      el!.classList.toggle("is-left", face < 0);
      // `translate` e não `transform`: a escala da abertura não pode mexer na posição
      if (speech) balloon!.style.translate = `${body.x + speech.dx}px ${body.y + speech.dy}px`;
      if (state === "glide") {
        const sway = Math.sin(((now - glideAt) / CONFIG.glideMs) * Math.PI * 2);
        sp!.style.rotate = `${((-scrollDir + sway) * CONFIG.glideTilt) / 2}deg`;
      }
    }

    function frame() {
      raf = 0;
      if (!alive || state === "hidden") return;
      const now = performance.now();

      // 1) leituras da página
      if (scrolling && !("onscrollend" in window) && now - lastScrollAt >= CONFIG.scrollStopMs) stopped();
      if (GROUNDED.has(state)) {
        const y = away ? body.y : floorY();
        if (y === null) {
          readZones();
          dropTo();
        } else {
          body.y = y;
          if ((scrolling || now < followUntil) && !away && now - zonesAt > CONFIG.zoneCheckMs) {
            readZones();
            if (nearestX(spansHere(y), body.x) !== body.x) dropTo();
            else checkSpeech();
          }
        }
      }
      if (state === "land" && now - landedAt >= CONFIG.landMs) {
        send({ type: "landDone" });
        settle(true);
      }

      // 2) física em passo fixo
      const taken = takeSteps(acc, now - last);
      last = now;
      acc = taken.acc;
      for (let i = 0; i < taken.steps; i++) step();

      // 3) escrita
      draw(now);
      debug?.draw({ surfaces: readSurfaces(), zones, floor, state: away ? `${state} (sem lugar)` : state, ...body });
      if (debug || scrolling || now < followUntil || MOVING.has(state)) raf ||= requestAnimationFrame(frame);
    }

    function wake() {
      if (raf || !alive || document.hidden || state === "hidden") return;
      last = performance.now();
      acc = 0;
      raf = requestAnimationFrame(frame);
    }

    /* ---------- eventos do navegador ---------- */

    function onScroll() {
      if (state === "hidden") return;
      const now = performance.now();
      const gap = now - lastScrollAt;
      // o primeiro evento depois de uma pausa não diz a velocidade: conta como 100 ms
      const ms = gap > CONFIG.scrollStopMs ? CONFIG.scrollStopMs : Math.max(gap, CONFIG.stepMs);
      const speed = ((scrollY - lastY) / ms) * 1000;
      if (scrollY !== lastY) scrollDir = scrollY > lastY ? 1 : -1;
      lastY = scrollY;
      lastScrollAt = now;
      scrolling = true;
      window.clearTimeout(chuteT);
      chuteT = 0;
      active();
      updateHit();
      window.clearTimeout(strollT);
      if (Math.abs(speed) > CONFIG.fastScroll) hush();
      if (still || keyboard) return wake();
      const before = state;
      if (before === "build" && Math.abs(speed) > CONFIG.fastScroll) endBuild();
      send({ type: "scroll", speed });
      if (state === "glide" && before !== "glide") {
        const off = body.y > view.h || body.y - size.h < 0;
        if (off || away) body = { ...body, y: view.h - CONFIG.dropHeight };
        body.vx = body.vy = 0;
        show(true);
      }
      wake();
    }

    const onWheel = () => {
      wheelAt = performance.now();
    };

    function stopped() {
      if (!scrolling || chuteT) return;
      if (state === "glide" && performance.now() - wheelAt < CONFIG.wheelMs) chuteT = window.setTimeout(rest, CONFIG.chuteHoldMs);
      else rest();
    }

    function rest() {
      chuteT = 0;
      if (!alive || state === "hidden") return;
      scrolling = false;
      updateHit();
      followUntil = performance.now() + CONFIG.followMs;
      wake();
      if (state === "glide") {
        measure();
        readZones();
        send({ type: "scrollStop" });
        dropTo(workSpot() ?? undefined);
      } else if (away && isSending(state)) {
        measure();
        readZones();
        place();
      } else settle();
    }

    function onLayout() {
      window.clearTimeout(layoutT);
      layoutT = window.setTimeout(() => {
        if (!alive || scrolling || state === "hidden") return;
        if (state === "watch" && !activeField()) send({ type: "blur" });
        if (state === "idle") settle();
        else measure();
        if (away && isSending(state)) {
          readZones();
          place();
        }
        if (keyboard && state !== "build" && !isSending(state)) vanish();
        followUntil = performance.now() + CONFIG.followMs;
        wake();
      }, CONFIG.layoutMs);
    }

    function onVisibility() {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else wake();
    }

    /** Botão do menu: esconder para tudo; mostrar recomeça de onde a página está. */
    function onToggle() {
      if (isMascotHidden()) {
        if (state === "build") endBuild();
        job = target = flight = null;
        window.clearTimeout(slowT);
        window.clearTimeout(chuteT);
        chuteT = 0;
        send({ type: "hide" });
        show(false);
        cancelAnimationFrame(raf);
        raf = 0;
        window.clearTimeout(strollT);
        window.clearTimeout(layoutT);
        window.clearTimeout(greetT);
        window.clearTimeout(sleepT);
      } else if (state === "hidden") {
        send({ type: "show" });
        enter();
      }
    }

    function enter() {
      measure();
      readZones();
      scrolling = false;
      lastY = scrollY;
      built = false;
      body = { ...body, y: Infinity }; // ainda não está na tela: entra caindo de perto
      dropTo(workSpot() ?? undefined);
      onLayout();
      greetT = window.setTimeout(greet, CONFIG.greetMs);
      lastActive = performance.now();
      waitSleep();
    }

    function onFocus(event: FocusEvent) {
      if ((event.target as Element).matches?.(FORM_FIELD)) {
        if (!target || target !== (event.target as Element).getAttribute("name")) target = null;
        turnToForm();
      }
      onLayout();
    }

    /** Digitou: fecha o balão e para de apontar. */
    function onInput() {
      hush();
      if (state === "point") endPose();
    }

    function onClick(event: MouseEvent) {
      if (event.target === hit) return poke();
      dismiss();
      const cube = (event.target as Element).closest?.(".pf-cube");
      if (cube) look(cube, CONFIG.gestureMs);
      // não há como saber se o e-mail foi enviado: só acena
      if ((event.target as Element).closest?.('a[href^="mailto:"]')) send({ type: "wave" });
      onLayout();
    }

    function onKey(event: KeyboardEvent) {
      active();
      if (event.key === "Escape") dismiss();
    }

    /** Clicar nele ou no balão não tira o foco de onde a pessoa está. */
    const keepFocus = (event: MouseEvent) => event.preventDefault();

    function onReplay() {
      if (state !== "idle") return;
      built = false;
      stageVisible = true;
      settle();
    }

    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("scrollend", stopped);
    addEventListener("wheel", onWheel, { passive: true });
    addEventListener("resize", onLayout);
    document.addEventListener("visibilitychange", onVisibility);
    replay?.addEventListener("click", onReplay);
    // o que muda sem mexer na altura da página: abrir detalhe, menu, teclado virtual
    document.addEventListener("click", onClick);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("input", onInput);
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusout", onLayout);
    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerdown", active, { passive: true });
    hit.addEventListener("mousedown", keepFocus);
    balloon.addEventListener("mousedown", keepFocus);
    visualViewport?.addEventListener("resize", onLayout);
    const unsubscribe = [subscribeMascot(onToggle), subscribeContact(onContact)];
    const ro = new ResizeObserver(onLayout);
    ro.observe(document.body);
    const mo = new MutationObserver(onChange); // idioma e tema
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "data-theme"] });
    const io = new IntersectionObserver(
      ([entry]) => {
        stageVisible = entry.isIntersecting;
        if (!stageVisible) {
          built = false;
          leaveBuild();
        } else settle();
      },
      { threshold: 0.35 },
    );
    if (stageWrap) io.observe(stageWrap);

    if (process.env.NODE_ENV === "development" && new URLSearchParams(location.search).get("mascote") === "debug") {
      void import("./mascot-debug.ts").then((m) => {
        if (!alive) return;
        debug = m.createMascotDebug(el);
        wake();
      });
    }

    if (isMascotHidden()) state = "hidden";
    el.dataset.mascotState = state;
    if (state !== "hidden") enter();

    return () => {
      // troca de modo com a página aberta: devolve o elemento como estava
      if (state === "build") endBuild();
      alive = false;
      sp.setAttribute("class", "pf-sprite");
      sp.style.rotate = "";
      el.className = "walker mascot is-gone";
      cancelAnimationFrame(raf);
      window.clearTimeout(strollT);
      window.clearTimeout(layoutT);
      window.clearTimeout(poseT);
      window.clearTimeout(slowT);
      window.clearTimeout(greetT);
      window.clearTimeout(sleepT);
      window.clearTimeout(changeT);
      window.clearTimeout(jumpT);
      window.clearTimeout(chuteT);
      endGesture();
      hush();
      removeEventListener("scroll", onScroll);
      removeEventListener("scrollend", stopped);
      removeEventListener("wheel", onWheel);
      removeEventListener("resize", onLayout);
      document.removeEventListener("visibilitychange", onVisibility);
      replay?.removeEventListener("click", onReplay);
      document.removeEventListener("click", onClick);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("input", onInput);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusout", onLayout);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerdown", active);
      hit.removeEventListener("mousedown", keepFocus);
      balloon.removeEventListener("mousedown", keepFocus);
      visualViewport?.removeEventListener("resize", onLayout);
      unsubscribe.forEach((off) => off());
      ro.disconnect();
      mo.disconnect();
      io.disconnect();
      debug?.destroy();
    };
  }, [still, small, reduced]);

  return (
    <>
      <div ref={elRef} className="walker mascot is-gone" aria-hidden="true">
        <Sprite />
        {CONFETTI.map((style, i) => (
          <i key={i} className="confetti" style={style} />
        ))}
        <div ref={hitRef} className="mascot-hit" />
      </div>
      <div ref={balloonRef} className="mascot-balloon" aria-hidden="true">
        {/* fora do Tab: o mesmo destino está no menu */}
        <a href="#projetos" tabIndex={-1} />
        <span />
      </div>
    </>
  );
}
