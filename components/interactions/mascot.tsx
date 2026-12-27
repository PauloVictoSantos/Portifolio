"use client";

/**
 * Mascote: anda pelos componentes da página (elementos marcados como superfícies),
 * pula entre eles, acompanha o scroll e, ao chegar na seção Skills, assume o
 * boneco do palco e arremessa os cubos (via stage-link).
 */

import { useEffect, useRef } from "react";
import { Sprite } from "@/components/ui/sprite";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { getPyramidPlay } from "@/lib/stage-link";

const JUMP_MAX = 80;
const G = 1800;
const SPEED = 95;
const REACH_X = 140;

const SURFACES =
  ".hero__ground, .hero__word-in, .hero__bl .pf-social, .hero__bl .pf-btn, .sec-title, .about__facts, .pf-bento__card, .work .pf-btn, .pf-project, .pf-project .pf-btn, .pf-tech, .pf-skill-detail, #replay, .plat, #stage .pf-cube, .contact-form, .contact-form .pf-btn, .pf-gooey, .foot";

interface Surface {
  el: HTMLElement;
  l: number;
  r: number;
  t: number;
  ok: boolean;
}

interface Jump {
  x0: number;
  y0: number;
  vx: number;
  vy0: number;
  T: number;
  t: number;
  s: Surface;
}

type MState = "idle" | "walking" | "jumping" | "falling" | "throwing" | "gone";

export function Mascot() {
  const elRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const el = elRef.current;
    const sp = el?.querySelector<SVGSVGElement>(".pf-sprite");
    const meEl = document.getElementById("me");
    const stageEl = document.getElementById("stage");
    const stageWrap = document.getElementById("stageWrap");
    const navEl = document.getElementById("nav");
    const heroGround = document.querySelector<HTMLElement>(".hero__ground");
    const replayBtn = document.getElementById("replay");
    if (!el || !sp || !meEl || !stageEl || !stageWrap || !navEl || !heroGround) return;

    let alive = true;
    let W = 42;
    let H = 48;
    let navB = 80;
    let reappearT = 0;

    // tamanho por tela; o boneco do palco é compensado para ficar igual na troca
    function size() {
      const sc = innerWidth < 480 ? 0.75 : innerWidth < 1024 ? 0.88 : 1;
      const k = stageEl!.getBoundingClientRect().width / 600 || 1;
      W = 42 * sc;
      H = 48 * sc;
      sp!.style.width = `${W}px`;
      sp!.style.height = `${H}px`;
      meEl!.style.setProperty("--f", (sc / k).toFixed(3));
    }
    size();

    const M = {
      x: 40,
      y: 0,
      s: null as Surface | null,
      face: 1 as 1 | -1,
      state: "idle" as MState,
      wait: 0.8,
      tx: 0,
      next: null as (() => void) | null,
      j: null as Jump | null,
      vy: 0,
      mode: "free" as "free" | "skills",
      tried: new Set<HTMLElement>(),
    };
    let S: Surface[] = [];
    let dirty = true;
    let lastCalc = 0;
    let last = performance.now();
    let outT = 0;
    let raf = 0;

    /* superfícies: recalculadas só em scroll/resize/mudança de layout, com throttle */
    const box = (e: HTMLElement) => {
      if (/^(H\d|P)$/.test(e.tagName)) {
        const r = document.createRange();
        r.selectNodeContents(e);
        return r.getBoundingClientRect();
      }
      return e.getBoundingClientRect();
    };
    const read = (s: Surface): Surface => {
      const r = box(s.el);
      s.l = r.left + scrollX;
      s.r = r.right + scrollX;
      s.t = r.top + scrollY + (/^(H\d|P)$/.test(s.el.tagName) ? r.height * 0.2 : 0);
      s.ok = r.width > 8 && !s.el.closest("[hidden]") && !s.el.classList.contains("is-loose");
      return s;
    };
    function calc() {
      navB = navEl!.getBoundingClientRect().bottom + 8;
      document.querySelectorAll<HTMLElement>(SURFACES).forEach((e) => e.setAttribute("data-mascot-surface", ""));
      S = [...document.querySelectorAll<HTMLElement>("[data-mascot-surface]")]
        .map((e) => read({ el: e, l: 0, r: 0, t: 0, ok: false }))
        .filter((s) => s.ok);
      dirty = false;
      lastCalc = performance.now();
    }
    const mark = () => {
      dirty = true;
    };
    const onResize = () => {
      mark();
      size();
    };
    addEventListener("scroll", mark, { passive: true });
    addEventListener("resize", onResize);
    const ro = new ResizeObserver(mark);
    ro.observe(document.body);

    const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
    const gap = (a: Surface, b: Surface) => Math.max(0, a.l - b.r, b.l - a.r);
    const vTop = () => scrollY + navB + H;
    const vBot = () => scrollY + innerHeight - 8;
    const inView = () => M.y > vTop() && M.y < vBot();
    const visible = (s: Surface) => s.t > vTop() && s.t < vBot();
    const reachable = () =>
      S.filter((s) => M.s && s.el !== M.s.el && M.y - s.t <= JUMP_MAX - 12 && gap(M.s, s) <= REACH_X);
    const surfOf = (e: HTMLElement): Surface =>
      S.find((s) => s.el === e) ?? read({ el: e, l: 0, r: 0, t: 0, ok: false });

    function setState(st: MState) {
      M.state = st;
      sp!.classList.toggle("is-walking", st === "walking");
      sp!.classList.toggle("is-jumping", st === "jumping" || st === "falling");
    }
    function idle(w?: number) {
      setState("idle");
      M.wait = w ?? 0.15 + Math.random() * 0.6;
    }
    function walkTo(x: number, next?: () => void) {
      if (!M.s) return;
      M.tx = clamp(x, M.s.l + W / 3, M.s.r - W / 3);
      M.next = next ?? null;
      setState("walking");
    }
    function jumpTo(s: Surface, lx: number, anyHeight?: boolean) {
      read(s);
      const apex = Math.min(M.y, s.t) - 12;
      if (!anyHeight && M.y - apex > JUMP_MAX) return idle(0.1); // inalcançável: nunca escala
      const vy0 = -Math.sqrt(2 * G * (M.y - apex));
      const T = -vy0 / G + Math.sqrt((2 * (s.t - apex)) / G);
      M.j = { x0: M.x, y0: M.y, vx: (lx - M.x) / T, vy0, T, t: 0, s };
      M.s = null;
      M.face = lx >= M.x ? 1 : -1;
      setState("jumping");
    }
    function goSurface(s: Surface) {
      const lx = clamp(M.x, s.l + W / 2, s.r - W / 2);
      walkTo(lx, () => jumpTo(s, lx));
    }
    function land(s: Surface) {
      M.s = s;
      M.y = s.t;
      M.j = null;
      M.tried.clear();
      if (M.mode === "skills") return arrive();
      idle(0.08 + Math.random() * 0.25);
    }
    function fall() {
      M.s = null;
      M.vy = 0;
      setState("falling");
    }
    function reappear(s: Surface | undefined, x?: number) {
      if (!s) return idle(0.5);
      setState("gone");
      el!.classList.add("is-gone");
      reappearT = window.setTimeout(() => {
        if (!alive) return;
        read(s);
        M.s = s;
        M.x = clamp(x ?? M.x, s.l + W / 2, s.r - W / 2);
        M.y = s.t;
        el!.classList.remove("is-gone");
        if (M.mode === "skills") arrive();
        else idle();
      }, 260);
    }
    const nearestVisible = () =>
      S.filter((s) => visible(s) && s.r - s.l > 60).sort(
        (a, b) => Math.abs((a.l + a.r) / 2 - M.x) - Math.abs((b.l + b.r) / 2 - M.x),
      )[0];

    /* acompanhar o scroll: sobe respeitando o pulo, desce de qualquer altura */
    function follow() {
      if (M.y >= vBot()) {
        const up = reachable()
          .filter((s) => s.t < M.y - 4)
          .sort((a, b) => a.t - b.t)[0];
        return up ? goSurface(up) : reappear(nearestVisible());
      }
      const down = S.filter((s) => visible(s) && s.t > M.y).sort(
        (a, b) => Math.abs((a.l + a.r) / 2 - M.x) - Math.abs((b.l + b.r) / 2 - M.x),
      )[0];
      if (!down) return reappear(nearestVisible());
      M.y = Math.max(M.y, scrollY - H); // entra caindo pelo topo
      jumpTo(down, clamp(M.x, down.l + W / 2, down.r - W / 2), true);
    }
    function decide() {
      if (!M.s) return;
      if (!inView()) return follow();
      const r = Math.random();
      const hops = reachable().filter(visible);
      if (r < 0.4 && hops.length) {
        const small = hops.filter((s) => s.r - s.l < 260);
        const pool = small.length && Math.random() < 0.7 ? small : hops;
        return goSurface(pool[(Math.random() * pool.length) | 0]);
      }
      if (r < 0.95) return walkTo(M.s.l + Math.random() * (M.s.r - M.s.l));
      idle();
    }
    /* ícone/botão no caminho: pula em cima (se couber no pulo) */
    function hopAhead() {
      for (const s of S) {
        if (!M.s || s.el === M.s.el || M.tried.has(s.el) || s.r - s.l > 260) continue;
        const rise = M.y - s.t;
        const ahead = M.face > 0 ? s.l - M.x : M.x - s.r;
        if (rise <= 4 || rise > JUMP_MAX - 12 || ahead < 0 || ahead > 46) continue;
        M.tried.add(s.el);
        if (Math.random() < 0.8) {
          M.next = null;
          return jumpTo(s, clamp(M.x + M.face * 40, s.l + W / 2, s.r - W / 2));
        }
      }
    }

    /* Skills: prioridade máxima, vai ao lugar fixo e fica travado até o fim do arremesso */
    function stageToDoc(x: number, y: number) {
      const r = stageEl!.getBoundingClientRect();
      const k = r.width / 600;
      return { x: r.left + scrollX + x * k, y: r.top + scrollY + y * k };
    }
    function goSkills() {
      if (M.mode === "skills") return;
      M.mode = "skills";
      M.next = null;
      calc();
      const plat = surfOf(document.querySelector<HTMLElement>(".plat")!);
      const p = stageToDoc(130, 96);
      if (M.state === "gone") return;
      if (plat.t < M.y - (JUMP_MAX - 12)) return reappear(plat, p.x);
      if (M.s) M.y = Math.max(M.y, scrollY - H);
      jumpTo(plat, p.x, true);
    }
    function arrive() {
      setState("throwing");
      el!.classList.add("is-hidden");
      const play = getPyramidPlay();
      if (!play) {
        el!.classList.remove("is-hidden");
        M.mode = "free";
        idle(0.4);
        return;
      }
      void play().then((pos) => {
        if (!alive) return;
        const d = stageToDoc(pos.x, pos.y);
        calc();
        Object.assign(M, { x: d.x, y: d.y, face: pos.face, mode: "free" });
        M.s =
          S.find((s) => s.el.classList.contains("plat") && d.x >= s.l - 4 && d.x <= s.r + 4) ?? null;
        el!.classList.remove("is-hidden");
        if (M.s) idle(0.4);
        else fall();
      });
    }

    function step(now: number) {
      if (!alive) return;
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      if (dirty && now - lastCalc > 120) calc();
      if (M.state !== "throwing" && M.state !== "gone") {
        if (M.s) {
          read(M.s);
          if (!M.s.ok || M.x < M.s.l - 4 || M.x > M.s.r + 4) fall();
          else M.y = M.s.t;
        }
        if (M.mode === "free" && M.s && (M.state === "idle" || M.state === "walking")) {
          outT = inView() ? 0 : outT + dt;
          if (outT > 0.25) {
            outT = 0;
            follow();
          }
        }
        if (M.state === "idle") {
          if ((M.wait -= dt) <= 0) decide();
        } else if (M.state === "walking") {
          const d = M.tx - M.x;
          const st = SPEED * dt;
          M.face = d >= 0 ? 1 : -1;
          if (Math.abs(d) <= st) {
            M.x = M.tx;
            const n = M.next;
            M.next = null;
            if (n) n();
            else idle();
          } else {
            M.x += Math.sign(d) * st;
            if (M.mode === "free") hopAhead();
          }
        } else if (M.state === "jumping" && M.j) {
          const j = M.j;
          j.t += dt;
          const t = Math.min(j.t, j.T);
          M.x = j.x0 + j.vx * t;
          M.y = j.y0 + j.vy0 * t + (G * t * t) / 2;
          if (j.t >= j.T) {
            read(j.s);
            if (j.s.ok && M.x >= j.s.l - 6 && M.x <= j.s.r + 6) land(j.s);
            else {
              M.vy = j.vy0 + G * j.T;
              setState("falling");
            }
          }
        } else if (M.state === "falling") {
          const y0 = M.y;
          M.vy = Math.min(M.vy + G * dt, 1600);
          M.y += M.vy * dt;
          const s = S.find((x) => M.x >= x.l && M.x <= x.r && x.t >= y0 - 1 && x.t <= M.y);
          if (s) land(read(s));
          else if (M.y > document.documentElement.scrollHeight + 200) reappear(nearestVisible());
        }
        el!.style.transform = `translate(${M.x - W / 2 - scrollX}px, ${M.y - H - scrollY}px)`;
        el!.classList.toggle("is-left", M.face < 0);
      }
      raf = requestAnimationFrame(step);
    }

    calc();
    M.s = surfOf(heroGround);
    M.y = M.s.t;
    idle(0.3);
    raf = requestAnimationFrame(step);

    const io = new IntersectionObserver(
      (es) => {
        if (es[0].isIntersecting) goSkills();
      },
      { threshold: 0.35 },
    );
    io.observe(stageWrap);
    replayBtn?.addEventListener("click", goSkills);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(reappearT);
      removeEventListener("scroll", mark);
      removeEventListener("resize", onResize);
      ro.disconnect();
      io.disconnect();
      replayBtn?.removeEventListener("click", goSkills);
    };
  }, [reduced]);

  if (reduced) return null;

  return (
    <div ref={elRef} className="walker mascot" aria-hidden="true">
      <Sprite />
    </div>
  );
}
