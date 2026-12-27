"use client";

/**
 * Mascote: escuta o navegador, chama a lógica e a física e escreve direto no elemento.
 * Coordenadas da tela; `y` é a altura dos pés. O loop só roda enquanto há movimento.
 */

import { useEffect, useRef } from "react";
import { Sprite } from "@/components/ui/sprite";
import { isMascotHidden, subscribeMascot } from "@/lib/mascot-visibility";
import { getPyramid, type StagePose } from "@/lib/stage-link";
import { useMedia } from "@/lib/use-media";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { next, type MascotEvent, type MascotState } from "./logic.ts";
import {
  airStep,
  CONFIG,
  freeSpans,
  isStandable,
  launch,
  nearestX,
  pickCorner,
  pickSpot,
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
  "main :is(a,button,input,textarea,label,h1,h2,h3,h4,p,dt,dd,li,small,span,svg[role=img],.pf-project img), .foot :is(a,span), #navMenu :is(a,button)";
const FIELD = "input,textarea,select,[contenteditable=true]";
const TEXT = "h1,h2,h3,h4,p,dt,dd,li,small,span";
const STATE_CLASS: Partial<Record<MascotState, string>> = {
  walk: "is-walking",
  jump: "is-jumping",
  fall: "is-jumping",
  glide: "is-gliding",
  land: "is-landing",
};

export function Mascot() {
  const elRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const small = useMedia("(max-width: 767.98px)");
  /** Sem andar nem planar: fica em um canto livre e só troca de lugar com opacidade. */
  const still = reduced || small;

  useEffect(() => {
    const el = elRef.current;
    const sp = el?.querySelector<SVGSVGElement>(".pf-sprite");
    const nav = document.getElementById("nav");
    if (!el || !sp || !nav) return;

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
    let away = true;
    let strolls = 0;

    let size = { w: CONFIG.width as number, h: CONFIG.height as number };
    let view: View = { w: 0, h: 0, top: 0 };
    let zones: Rect[] = [];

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
    let followUntil = 0;
    let strollT = 0;
    let layoutT = 0;

    let stageVisible = false;
    let built = false;
    let buildId = 0;
    /** Maior altura visível com esta largura: menos que isso, com um campo em foco, é o teclado virtual. */
    let tallest = { w: 0, h: 0 };
    let keyboard = false;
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
      sp!.style.width = `${size.w}px`;
      sp!.style.height = `${size.h}px`;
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

    function readZones() {
      zonesAt = performance.now();
      zones = [];
      const range = document.createRange();
      for (const node of document.querySelectorAll<HTMLElement>(ZONES)) {
        const outer = node.getBoundingClientRect();
        if (!outer.width || outer.bottom <= 0 || outer.top >= view.h) continue;
        if (node.closest("[aria-hidden=true], .sr-only, #stage")) continue;
        let r = outer;
        if (node.matches(TEXT)) {
          range.selectNodeContents(node);
          r = range.getBoundingClientRect();
        }
        zones.push({ l: r.left, r: r.right, t: r.top, b: r.bottom });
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
      const from = STATE_CLASS[state];
      if (from) sp!.classList.remove(from);
      state = to;
      const cls = STATE_CLASS[state];
      if (cls) sp!.classList.add(cls);
      el!.dataset.mascotState = state;
      if (state !== "glide") sp!.style.rotate = "";
      if (state === "glide") glideAt = performance.now();
      if (state === "land") landedAt = performance.now();
      if (state !== "walk") body.vx = state === "fall" ? body.vx : 0;
      if (state !== "walk") onArrive = null;
      wake();
    }

    function show(visible: boolean) {
      if (away === !visible) return;
      away = !visible;
      el!.classList.toggle("is-gone", away);
    }

    /** Sem lugar agora: some até a página parar em outro ponto. */
    function vanish() {
      floor = null;
      show(false);
      send({ type: "noFloor" });
    }

    /** Parado: fica no canto livre. Durante a rolagem só some; volta quando a página para. */
    function toCorner() {
      const x = scrolling ? null : pickCorner(away ? null : body.x, view, size, zones);
      if (x === null) return vanish();
      const moved = !away && x !== body.x;
      floor = null;
      body = { x, y: view.h, vx: 0, vy: 0 };
      face = x > view.w / 2 ? -1 : 1;
      if (moved) el!.animate([{ opacity: 0 }, { opacity: 1 }], CONFIG.fadeMs);
      send({ type: "noFloor" });
      draw(performance.now());
      show(true);
    }

    /** Escolhe o novo chão e cai nele. Longe demais, recomeça 160 px acima: nunca cai a página inteira. */
    function dropTo(target?: { el: HTMLElement; x: number }) {
      if (state === "hidden") return;
      if (keyboard) return vanish();
      if (still) return toCorner();
      let x: number;
      let y: number;
      if (target) {
        floor = target.el;
        x = target.x;
        y = surfaceOf(target.el).t;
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
    function settle(): void {
      if (state !== "idle" || scrolling || !alive) return;
      measure();
      readZones();
      const work = workSpot();
      if (work) {
        const pyramid = getPyramid();
        if (pyramid && (still || (floor === work.el && !away))) return startBuild(pyramid.play);
        return dropTo(work);
      }
      const y = away || keyboard ? null : floorY();
      if (y === null || still) return dropTo();
      const x = nearestX(spansHere(y), body.x);
      if (x === null || Math.abs(x - body.x) > CONFIG.strollMax) return dropTo();
      if (Math.abs(x - body.x) > 0.5) return walkTo(x);
      window.clearTimeout(strollT);
      if (strolls > 0)
        strollT = window.setTimeout(
          stroll,
          CONFIG.strollMinMs + Math.random() * (CONFIG.strollMaxMs - CONFIG.strollMinMs),
        );
    }

    function walkTo(x: number, then?: () => void) {
      goalX = x;
      send({ type: "walk" });
      if (state === "walk") onArrive = then ?? null;
    }

    /** Uma volta curta, ou um pulo para a superfície vizinha. Depois fica quieto até o próximo evento. */
    function stroll() {
      if (state !== "idle" || scrolling || !alive || away) return;
      strolls--;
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
      if (jumps.length && Math.random() < 0.5) {
        const { s, x, from } = jumps[Math.floor(Math.random() * jumps.length)];
        return walkTo(from, () => {
          floor = s.el;
          body = launch(body, { x, y: surfaceOf(s.el).t });
          face = x >= body.x ? 1 : -1;
          const { vx } = body;
          send({ type: "jump" });
          body.vx = vx;
        });
      }
      const room = Math.min(CONFIG.strollMax, span[1] - span[0]);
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
        const result = walkStep(body, goalX);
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
      } else if (state === "glide") {
        // plana perto do chão, na margem mais próxima, para pousar logo que a rolagem parar
        const k = Math.min(1, (CONFIG.glideFollow * CONFIG.stepMs) / 1000);
        const margin = size.w / 2;
        const side = body.x < view.w / 2 ? margin : view.w - margin;
        body.x += (side - body.x) * k;
        body.y += (view.h - CONFIG.dropHeight - body.y) * k;
      }
    }

    function draw(now: number) {
      el!.style.transform = `translate(${body.x - size.w / 2}px, ${body.y - size.h}px)`;
      el!.classList.toggle("is-left", face < 0);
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
      if (state === "idle" || state === "walk" || state === "land") {
        const y = away ? body.y : floorY();
        if (y === null) {
          readZones();
          dropTo();
        } else {
          body.y = y;
          if ((scrolling || now < followUntil) && !away && now - zonesAt > CONFIG.zoneCheckMs) {
            readZones();
            if (nearestX(spansHere(y), body.x) !== body.x) dropTo();
          }
        }
      }
      if (state === "land" && now - landedAt >= CONFIG.landMs) {
        send({ type: "landDone" });
        settle();
      }

      // 2) física em passo fixo
      const taken = takeSteps(acc, now - last);
      last = now;
      acc = taken.acc;
      for (let i = 0; i < taken.steps; i++) step();

      // 3) escrita
      draw(now);
      debug?.draw({ surfaces: readSurfaces(), zones, floor, state: away ? `${state} (sem lugar)` : state, ...body });
      if (debug || scrolling || now < followUntil || (state !== "idle" && state !== "build")) raf ||= requestAnimationFrame(frame);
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
      strolls = 1;
      window.clearTimeout(strollT);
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

    function stopped() {
      if (!scrolling) return;
      scrolling = false;
      followUntil = performance.now() + CONFIG.followMs;
      wake();
      if (state === "glide") {
        measure();
        readZones();
        send({ type: "scrollStop" });
        dropTo(workSpot() ?? undefined);
      } else settle();
    }

    function onLayout() {
      window.clearTimeout(layoutT);
      layoutT = window.setTimeout(() => {
        if (!alive || scrolling || state === "hidden") return;
        if (state === "idle") settle();
        else measure();
        if (keyboard && state !== "build") vanish();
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
        send({ type: "hide" });
        show(false);
        cancelAnimationFrame(raf);
        raf = 0;
        window.clearTimeout(strollT);
        window.clearTimeout(layoutT);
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
      strolls = 1;
      built = false;
      body = { ...body, y: Infinity }; // ainda não está na tela: entra caindo de perto
      dropTo(workSpot() ?? undefined);
      onLayout();
    }

    function onReplay() {
      if (state !== "idle") return;
      built = false;
      stageVisible = true;
      settle();
    }

    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("scrollend", stopped);
    addEventListener("resize", onLayout);
    document.addEventListener("visibilitychange", onVisibility);
    replay?.addEventListener("click", onReplay);
    // o que muda sem mexer na altura da página: abrir detalhe, menu, teclado virtual
    document.addEventListener("click", onLayout);
    document.addEventListener("focusin", onLayout);
    document.addEventListener("focusout", onLayout);
    visualViewport?.addEventListener("resize", onLayout);
    const unsubscribe = subscribeMascot(onToggle);
    const ro = new ResizeObserver(onLayout);
    ro.observe(document.body);
    const mo = new MutationObserver(onLayout); // idioma e tema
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
      removeEventListener("scroll", onScroll);
      removeEventListener("scrollend", stopped);
      removeEventListener("resize", onLayout);
      document.removeEventListener("visibilitychange", onVisibility);
      replay?.removeEventListener("click", onReplay);
      document.removeEventListener("click", onLayout);
      document.removeEventListener("focusin", onLayout);
      document.removeEventListener("focusout", onLayout);
      visualViewport?.removeEventListener("resize", onLayout);
      unsubscribe();
      ro.disconnect();
      mo.disconnect();
      io.disconnect();
      debug?.destroy();
    };
  }, [still]);

  return (
    <div ref={elRef} className="walker mascot is-gone" aria-hidden="true">
      <Sprite />
    </div>
  );
}
