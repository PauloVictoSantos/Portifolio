"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { SKILLS, type Skill } from "@/content/skills";
import { registerPyramid, type StagePose } from "@/lib/stage-link";

/* Palco de 600×560 (escalado para caber no wrap). Pirâmide de baixo para cima. */
const FLOOR = 540;
const P = 96; // y das plataformas
const SW = 42;
const SH = 48;
const CW = 80;
const CH = 64;
const GAP = 8;
const VG = 6;
const G = 1800;
const ROW_SIZES = [6, 5, 3, 2, 1];
const PILE = [
  { x: 455, y: P - 64 },
  { x: 434, y: P - 32 },
  { x: 476, y: P - 32 },
];
/* bordas do vão entre as plataformas (236–364) e ponto de pegar na pilha */
const LEFT_EDGE = 214;
const RIGHT_EDGE = 386;
const PICK = 412;

export interface CubeLayout {
  skill: Skill;
  sx: number;
  sy: number;
}

/** Posições finais dos cubos na pirâmide (determinístico a partir de SKILLS). */
export function computeLayout(): CubeLayout[] {
  const out: CubeLayout[] = [];
  let y = FLOOR;
  let i = 0;
  for (const n of ROW_SIZES) {
    y -= CH;
    let x = 300 - (n * CW + (n - 1) * GAP) / 2;
    for (let j = 0; j < n; j++, i++) {
      out.push({ skill: SKILLS[i], sx: x, sy: y });
      x += CW + GAP;
    }
    y -= VG;
  }
  return out;
}

interface CubeState {
  skill: Skill;
  el: HTMLButtonElement;
  sx: number;
  sy: number;
  x: number;
  y: number;
  k: number;
}

interface UsePyramidOptions {
  wrapRef: RefObject<HTMLDivElement | null>;
  stageRef: RefObject<HTMLDivElement | null>;
  meRef: RefObject<HTMLDivElement | null>;
  cubesRef: RefObject<Map<string, HTMLButtonElement>>;
  /** Pirâmide já montada, sem o boneco: movimento reduzido ou mascote escondido. */
  ready: boolean;
}

export interface PyramidApi {
  /** Cubo em voo ou ainda na pilha — não selecionável. */
  isCubeLocked: (name: string) => boolean;
  /** Reinicia e roda a sequência de arremesso (usada pelo replay/mascote). */
  play: () => Promise<StagePose>;
}

export function usePyramid({ wrapRef, stageRef, meRef, cubesRef, ready }: UsePyramidOptions): PyramidApi {
  const state = useRef({
    C: [] as CubeState[],
    thrown: [] as CubeState[],
    cx: 130,
    cy: P,
    face: 1 as 1 | -1,
    held: null as CubeState | null,
    seq: 0,
  });
  const playRef = useRef<(() => Promise<StagePose>) | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const stage = stageRef.current;
    const me = meRef.current;
    if (!wrap || !stage || !me) return;
    const sp = me.querySelector<SVGSVGElement>(".pf-sprite");
    if (!sp) return;

    const S = state.current;
    S.C = computeLayout().flatMap((l) => {
      const el = cubesRef.current.get(l.skill.n);
      return el ? [{ skill: l.skill, el, sx: l.sx, sy: l.sy, x: l.sx, y: l.sy, k: 1 }] : [];
    });
    S.thrown = S.C.filter((c) => c.skill.thrown);

    // o boneco do palco pode ser ampliado pelo mascote (--f)
    const fz = () => parseFloat(me.style.getPropertyValue("--f")) || 1;

    function draw() {
      me!.style.transform = `translate(${S.cx - SW / 2}px, ${S.cy - SH}px)`;
      me!.classList.toggle("is-left", S.face < 0);
      if (S.held) {
        S.held.x = S.cx - (CW * S.held.k) / 2;
        S.held.y = S.cy - SH * fz() - CH * S.held.k + 2;
      }
      S.C.forEach((c) => {
        c.el.style.transform = `translate(${c.x}px, ${c.y}px) scale(${c.k})`;
      });
    }
    function fit() {
      const k = Math.min(1, wrap!.clientWidth / 600);
      stage!.style.transform = `scale(${k})`;
      wrap!.style.height = `${560 * k}px`;
    }

    const frame = (dur: number, fn: (k: number) => void, id: number) =>
      new Promise<void>((res, rej) => {
        const s = performance.now();
        (function f(n: number) {
          if (id !== S.seq) return rej(new Error("cancelled"));
          const k = Math.min(1, (n - s) / dur);
          fn(k);
          draw();
          if (k < 1) requestAnimationFrame(f);
          else res();
        })(s);
      });
    const wait = (d: number, id: number) =>
      new Promise<void>((res, rej) =>
        setTimeout(() => (id === S.seq ? res() : rej(new Error("cancelled"))), d),
      );
    async function walkTo(x: number, id: number) {
      if (Math.abs(x - S.cx) < 1) return;
      const x0 = S.cx;
      S.face = x > x0 ? 1 : -1;
      sp!.classList.add("is-walking");
      await frame((Math.abs(x - x0) / 120) * 1000, (k) => (S.cx = x0 + (x - x0) * k), id);
      sp!.classList.remove("is-walking");
    }
    async function jumpTo(x: number, id: number) {
      const x0 = S.cx;
      S.face = x > x0 ? 1 : -1;
      sp!.classList.add("is-jumping");
      await frame(
        560,
        (k) => {
          S.cx = x0 + (x - x0) * k;
          S.cy = P - 60 * 4 * k * (1 - k);
        },
        id,
      );
      S.cy = P;
      sp!.classList.remove("is-jumping");
    }
    async function pick(c: CubeState, id: number) {
      await walkTo(PICK, id);
      S.face = 1;
      const x0 = c.x;
      const y0 = c.y;
      sp!.classList.add("is-carrying");
      await frame(
        220,
        (k) => {
          c.x = x0 + (S.cx - (CW * c.k) / 2 - x0) * k;
          c.y = y0 + (S.cy - SH * fz() - CH * c.k + 2 - y0) * k;
        },
        id,
      );
      S.held = c;
    }
    // lançamento balístico: o boneco vira para a vaga e joga; o cubo segue gravidade até pousar
    async function toss(c: CubeState, id: number) {
      S.face = c.sx + CW / 2 > S.cx ? 1 : -1;
      draw();
      await wait(140, id);
      S.held = null;
      sp!.classList.remove("is-carrying");
      c.el.classList.add("is-loose");
      const x0 = c.x;
      const y0 = c.y;
      const k0 = c.k;
      const T = 0.66;
      const vx = (c.sx - x0) / T;
      const vy = (c.sy - y0 - (G * T * T) / 2) / T;
      await frame(
        T * 1000,
        (k) => {
          const t = k * T;
          c.x = x0 + vx * t;
          c.y = y0 + vy * t + (G * t * t) / 2;
          c.k = k0 + (1 - k0) * k;
        },
        id,
      );
      await frame(240, (k) => (c.y = c.sy - 12 * Math.sin(Math.PI * k)), id);
      await frame(150, (k) => (c.y = c.sy - 4 * Math.sin(Math.PI * k)), id);
      c.el.classList.remove("is-loose");
      c.el.disabled = false;
    }
    async function run() {
      const id = ++S.seq;
      try {
        await wait(300, id);
        await walkTo(LEFT_EDGE, id);
        await jumpTo(RIGHT_EDGE, id);
        for (const c of S.thrown) {
          await pick(c, id);
          const goRight = c.sx + CW / 2 > 300; // vaga à direita: joga da borda esquerda
          await walkTo(RIGHT_EDGE, id);
          if (goRight) await jumpTo(LEFT_EDGE, id);
          await toss(c, id);
          if (goRight) {
            await wait(200, id);
            await jumpTo(RIGHT_EDGE, id);
          }
          await wait(150, id);
        }
      } catch {
        /* sequência cancelada por replay/unmount */
      }
    }
    function reset() {
      S.seq++;
      S.held = null;
      sp!.setAttribute("class", "pf-sprite");
      S.cx = 130;
      S.cy = P;
      S.face = 1;
      S.C.forEach((c) => {
        c.x = c.sx;
        c.y = c.sy;
        c.k = 1;
        c.el.classList.remove("is-loose");
      });
      S.thrown.forEach((c, i) => {
        c.k = 40 / CW;
        c.x = PILE[i].x;
        c.y = PILE[i].y;
        c.el.disabled = true; // na pilha ainda não é clicável; a lista da camada já mostra a skill
      });
      draw();
    }
    function finish() {
      S.seq++;
      S.held = null;
      sp!.setAttribute("class", "pf-sprite");
      me!.classList.remove("is-on");
      S.C.forEach((c) => {
        c.x = c.sx;
        c.y = c.sy;
        c.k = 1;
        c.el.classList.remove("is-loose");
        c.el.disabled = false;
      });
      draw();
    }
    // chamado pelo mascote: joga as caixas e devolve onde o boneco terminou
    async function play(): Promise<StagePose> {
      me!.classList.add("is-on");
      reset();
      const id = S.seq + 1; // o número que run() vai usar
      await run();
      if (id === S.seq) me!.classList.remove("is-on"); // outra montagem já começou
      return { x: S.cx, y: S.cy, face: S.face };
    }

    // o observador já chama fit() antes da primeira pintura, sem forçar um cálculo de layout aqui
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);

    if (ready) finish();
    else reset();

    registerPyramid(ready ? null : { play, finish });
    playRef.current = play;

    return () => {
      S.seq++;
      ro.disconnect();
      registerPyramid(null);
      playRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const isCubeLocked = useCallback((name: string) => {
    const c = state.current.C.find((x) => x.skill.n === name);
    if (!c) return false;
    return c.el.classList.contains("is-loose") || (Boolean(c.skill.thrown) && c.k < 1);
  }, []);

  const play = useCallback(async (): Promise<StagePose> => {
    if (playRef.current) return playRef.current();
    return { x: RIGHT_EDGE, y: P, face: -1 };
  }, []);

  return { isCubeLocked, play };
}
