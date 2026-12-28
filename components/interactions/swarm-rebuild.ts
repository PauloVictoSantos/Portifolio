/**
 * Swarm Rebuild — implementação própria, inspirada no comportamento da extensão
 * Swarm Cursors (github.com/DhvanilPatel/swarm-cursors). O repositório não tem
 * licença, então nenhum código dele foi copiado.
 *
 * O HTML do mockup é a fonte da verdade: a animação só esconde e revela os
 * elementos que já existem. Peças marcadas com data-sw
 * (b caixa · t texto · l borda · g guia · d duplicado).
 */

type TaskKind = "b" | "t" | "l" | "g" | "d";

interface Task {
  k: TaskKind;
  el: HTMLElement;
  deps: Task[];
  taken?: boolean;
  done?: boolean;
  range?: Range;
  off?: Animation;
  src?: HTMLElement | null;
}

interface Agent {
  el: HTMLDivElement;
  svg: SVGSVGElement;
  c: string;
  s: string;
  x: number;
  y: number;
  tx: number | null;
  ty: number;
  lag: number;
}

export interface SwarmOptions {
  agents: number;
  cursor: number;
  ruler: number;
  badge: number;
  auto?: boolean;
  onStart?: () => void;
  onDone?: () => void;
}

export interface SwarmInstance {
  run: () => Promise<void>;
  destroy: () => void;
}

const COLORS = ["#FF5C39", "#B26BFF", "#25B0FF", "#18C964", "#FFB020", "#FF4FA0", "#00C2B8", "#7C83FF"];
const ARROW = "M3 2.5 L3 18.5 L7.4 14.3 L10.3 20.8 L13.1 19.6 L10.3 13.2 L16.3 13.1 Z";

/** [desenho, ponto ativo x, y] em um viewBox 24×24 */
const SHAPE: Record<string, [(c: string) => string, number, number]> = {
  arrow: [(c) => `<path d="${ARROW}" fill="${c}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>`, 3, 2.5],
  dup: [(c) => `<path d="${ARROW}" transform="translate(4.5 3.5)" fill="#fff" stroke="${c}" stroke-width="1.3" stroke-linejoin="round"/><path d="${ARROW}" fill="${c}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>`, 3, 2.5],
  cross: [(c) => `<path d="M12 3v18M3 12h18" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><path d="M12 3v18M3 12h18" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`, 12, 12],
  ibeam: [(c) => `<path d="M9 4h6M12 4v16M9 20h6" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><path d="M9 4h6M12 4v16M9 20h6" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`, 12, 12],
  pen: [(c) => `<path d="M3 3l11 4 4 4-7 7-4-4z" fill="${c}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/><path d="M18 11l3 3-7 7-3-3" fill="${c}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/><circle cx="10.5" cy="10.5" r="1.6" fill="#fff"/>`, 3, 3],
  ew: [(c) => `<path d="M2.5 12l4.5-4.5v3h10v-3l4.5 4.5-4.5 4.5v-3h-10v3z" fill="${c}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>`, 12, 12],
};

/* texto escondido sem sair do DOM, via CSS Custom Highlight API */
let hlCache: Highlight | null | undefined;
function getHl(): Highlight | null {
  if (hlCache !== undefined) return hlCache;
  hlCache = typeof Highlight !== "undefined" && CSS.highlights ? new Highlight() : null;
  if (hlCache) CSS.highlights.set("sw-hide", hlCache);
  return hlCache;
}

const tween = (dur: number, fn: (k: number) => void) =>
  new Promise<void>((res) => {
    const s = performance.now();
    (function f(n: number) {
      const k = Math.min(1, (n - s) / dur);
      fn(k);
      if (k < 1) requestAnimationFrame(f);
      else res();
    })(s);
  });
const sleep = (d: number) => new Promise<void>((r) => setTimeout(r, d));
const ease = (k: number) => 1 - Math.pow(1 - k, 3);
const cssVar = (n: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(n).trim();

function div(cls: string, parent: HTMLElement): HTMLDivElement {
  const d = document.createElement("div");
  d.className = cls;
  parent.appendChild(d);
  return d;
}
function fadeOut(el: HTMLElement) {
  return el
    .animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" })
    .finished.then(() => el.remove());
}

export function setupSwarm(screen: HTMLElement, opts: SwarmOptions): SwarmInstance | null {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = screen.querySelector<HTMLElement>("[data-swarm-src]");
  if (reduced || !root) return null;

  const { agents: N, cursor, ruler, badge, onStart, onDone, auto = true } = opts;
  let running = false;
  let done = false;
  let dead = false;
  let layer: HTMLDivElement | null = null;
  let A: Agent[] = [];
  let hover: { x: number; y: number } | null = null;
  let raf = 0;

  const rel = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const c = screen.getBoundingClientRect();
    return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
  };

  /* cursores */
  function shape(a: Agent, s: string) {
    if (a.s === s) return;
    a.s = s;
    a.svg.innerHTML = SHAPE[s][0](a.c);
  }
  function render() {
    A.forEach((a) => {
      const k = cursor / 24;
      a.el.style.transform = `translate(${a.x - SHAPE[a.s][1] * k}px, ${a.y - SHAPE[a.s][2] * k}px)`;
    });
  }
  function loop() {
    A.forEach((a) => {
      if (a.tx != null) {
        a.x += (a.tx - a.x) * a.lag;
        a.y += (a.ty - a.y) * a.lag;
      }
    });
    render();
    raf = (running || hover) && !dead ? requestAnimationFrame(loop) : 0;
  }
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(loop);
  };
  const moveTo = (a: Agent, x: number, y: number) => {
    a.tx = null;
    const x0 = a.x;
    const y0 = a.y;
    const d = Math.hypot(x - x0, y - y0);
    return tween(Math.min(650, 160 + d * 1.4), (k) => {
      const e = ease(k);
      a.x = x0 + (x - x0) * e;
      a.y = y0 + (y - y0) * e;
    });
  };

  /* contorno de seleção com alças, badge de tamanho, cursor de texto */
  interface Box {
    x: number;
    y: number;
    w: number;
    h: number;
  }
  function sel(r: Box) {
    const s = div("sw-sel", layer as HTMLElement);
    place(s, r);
    s.innerHTML = "<i></i><i></i><i></i><i></i>";
    return s;
  }
  function place(el: HTMLElement, r: Box) {
    Object.assign(el.style, {
      left: `${r.x}px`,
      top: `${r.y}px`,
      width: `${r.w}px`,
      height: `${r.h}px`,
    });
  }

  /* tarefas */
  const DO: Record<TaskKind, (t: Task, a: Agent) => Promise<void>> = {
    // caixa: mira, arrasto com tamanho ao vivo, preenche
    async b(t, a) {
      const r = rel(t.el);
      shape(a, "cross");
      await moveTo(a, r.x, r.y);
      const box = div("sw-draw", layer as HTMLElement);
      const bd = div("sw-badge", layer as HTMLElement);
      await tween(Math.min(800, 380 + (r.w + r.h) * 0.5), (k) => {
        const e = ease(k);
        const w = r.w * e;
        const h = r.h * e;
        place(box, { x: r.x, y: r.y, w, h });
        a.x = r.x + w;
        a.y = r.y + h;
        bd.textContent = `${Math.round(w)} × ${Math.round(h)}`;
        bd.style.left = `${Math.min(Math.max(r.x + w / 2, 30), screen.clientWidth - 30)}px`;
        bd.style.top = `${Math.min(r.y + h, screen.clientHeight - badge * 2.4)}px`;
      });
      t.el.removeAttribute("data-sw-off");
      t.el.animate([{ opacity: 0 }, { opacity: 1 }], 180);
      box.remove();
      void fadeOut(bd);
      const s = sel(r);
      await sleep(220);
      s.remove();
      shape(a, "arrow");
    },
    // texto: digitado letra a letra com caret
    async t(t, a) {
      const hl = getHl();
      if (!t.range || !hl) return;
      const nodes: Text[] = [];
      const w = document.createTreeWalker(t.el, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) nodes.push(w.currentNode as Text);
      const len = nodes.reduce((n, x) => n + x.length, 0);
      if (!len) {
        hl.delete(t.range);
        return;
      }
      const at = (i: number): [Text, number] => {
        for (const n of nodes) {
          if (i <= n.length) return [n, i];
          i -= n.length;
        }
        const last = nodes[nodes.length - 1];
        return [last, last.length];
      };
      const caretAt = (i: number) => {
        const r = document.createRange();
        const [n, o] = at(Math.max(1, i));
        r.setStart(n, o - 1);
        r.setEnd(n, o);
        const rects = [...r.getClientRects()];
        const q = rects[rects.length - 1];
        const c = screen.getBoundingClientRect();
        return q ? { x: (i ? q.right : q.left) - c.left, y: q.top - c.top, h: q.height } : null;
      };
      const s = sel(rel(t.el));
      const caret = div("sw-caret", layer as HTMLElement);
      shape(a, "ibeam");
      const p0 = caretAt(0);
      if (p0) await moveTo(a, p0.x, p0.y + p0.h / 2);
      let i = 0;
      await tween(Math.min(1400, len * (len > 40 ? 22 : 45)), (k) => {
        const n = Math.ceil(k * len);
        if (n === i || !t.range) return;
        i = n;
        t.range.setStart(...at(i));
        const p = caretAt(i);
        if (p) {
          place(caret, { x: p.x, y: p.y, w: 1.5, h: p.h });
          a.x = p.x + 4;
          a.y = p.y + p.h / 2;
        }
      });
      hl.delete(t.range);
      caret.remove();
      s.remove();
      shape(a, "arrow");
    },
    // borda: traçada com a caneta
    async l(t, a) {
      const r = rel(t.el);
      const cs = getComputedStyle(t.el);
      const rx = parseFloat(cs.borderTopLeftRadius) || 0;
      const all = (["Top", "Right", "Bottom", "Left"] as const).every(
        (side) => parseFloat(cs.getPropertyValue(`border-${side.toLowerCase()}-width`)) > 0,
      );
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "sw-pen");
      (layer as HTMLElement).appendChild(svg);
      const path = document.createElementNS(svg.namespaceURI, "path") as SVGPathElement;
      svg.appendChild(path);
      const x = r.x + 0.5;
      const y = r.y + 0.5;
      const w = r.w - 1;
      const h = r.h - 1;
      const q = Math.min(rx, w / 2, h / 2);
      path.setAttribute(
        "d",
        all
          ? `M${x + q} ${y}H${x + w - q}A${q} ${q} 0 0 1 ${x + w} ${y + q}V${y + h - q}A${q} ${q} 0 0 1 ${x + w - q} ${y + h}H${x + q}A${q} ${q} 0 0 1 ${x} ${y + h - q}V${y + q}A${q} ${q} 0 0 1 ${x + q} ${y}`
          : `M${x} ${y + h}H${x + w}`,
      );
      const L = path.getTotalLength();
      path.style.strokeDasharray = String(L);
      path.style.strokeDashoffset = String(L);
      shape(a, "pen");
      const p0 = path.getPointAtLength(0);
      await moveTo(a, p0.x, p0.y);
      await tween(Math.min(900, 300 + L * 0.6), (k) => {
        const e = ease(k);
        const p = path.getPointAtLength(L * e);
        path.style.strokeDashoffset = String(L * (1 - e));
        a.x = p.x;
        a.y = p.y;
      });
      t.el.removeAttribute("data-sw-off");
      t.el.animate([{ opacity: 0 }, { opacity: 1 }], 180);
      void fadeOut(svg as unknown as HTMLElement);
      shape(a, "arrow");
    },
    // guia: arrastada da régua; o texto encaixa nela
    async g(t, a) {
      const r = rel(t.el);
      const gd = div("sw-guide", layer as HTMLElement);
      shape(a, "ew");
      await moveTo(a, ruler / 2, r.y + r.h / 2);
      await tween(480, (k) => {
        const x = ruler + (r.x - 12 - ruler) * ease(k);
        gd.style.left = `${x}px`;
        a.x = x;
      });
      t.off?.cancel();
      t.el.animate([{ translate: "12px 0" }, { translate: "0 0" }], {
        duration: 320,
        easing: cssVar("--ease-spring") || "ease-out",
      });
      await sleep(260);
      shape(a, "arrow");
    },
    // duplicado: Option-drag a partir do irmão original
    async d(t, a) {
      if (!t.src) return;
      const s = rel(t.src);
      const r = rel(t.el);
      const gh = div("sw-ghost", layer as HTMLElement);
      shape(a, "dup");
      await moveTo(a, s.x + s.w / 2, s.y + s.h / 2);
      await tween(480, (k) => {
        const e = ease(k);
        const b = {
          x: s.x + (r.x - s.x) * e,
          y: s.y + (r.y - s.y) * e,
          w: s.w + (r.w - s.w) * e,
          h: s.h + (r.h - s.h) * e,
        };
        place(gh, b);
        a.x = b.x + b.w / 2;
        a.y = b.y + b.h / 2;
      });
      gh.remove();
      t.el.removeAttribute("data-sw-off");
      const sl = sel(r);
      await sleep(200);
      sl.remove();
      shape(a, "arrow");
    },
  };

  function build(): Task[] {
    const tasks: Task[] = [];
    const first = new Map<HTMLElement, Task>();
    const last = new Map<HTMLElement, Task>();
    const hl = getHl();
    root!.querySelectorAll<HTMLElement>("[data-sw]").forEach((el) => {
      const anc = el.parentElement?.closest<HTMLElement>("[data-sw]") ?? null;
      const up = anc && root!.contains(anc) ? last.get(anc) : undefined;
      let prev: Task | undefined;
      (el.dataset.sw ?? "").split(" ").forEach((k) => {
        const t: Task = { k: k as TaskKind, el, deps: [prev || up].filter(Boolean) as Task[] };
        if (k === "d") {
          let s = el.previousElementSibling as HTMLElement | null;
          while (s && (s.dataset.sw ?? "").split(" ")[0] === "d")
            s = s.previousElementSibling as HTMLElement | null;
          t.src = s;
          const srcTask = s ? first.get(s) : undefined;
          if (srcTask) t.deps.push(srcTask);
        }
        if (k === "t" && hl) {
          t.range = document.createRange();
          t.range.selectNodeContents(t.el);
          hl.add(t.range);
        }
        if (k === "g")
          t.off = el.animate([{ translate: "12px 0" }, { translate: "12px 0" }], {
            duration: 1,
            fill: "forwards",
          });
        if (/[bld]/.test(k)) el.setAttribute("data-sw-off", "");
        tasks.push(t);
        if (!first.has(el)) first.set(el, t);
        prev = t;
      });
      if (prev) last.set(el, prev);
    });
    return tasks;
  }

  async function worker(a: Agent, tasks: Task[]) {
    for (;;) {
      if (dead) return;
      const t = tasks.find((x) => !x.taken && x.deps.every((d) => d.done));
      if (!t) {
        if (tasks.every((x) => x.taken)) return;
        await sleep(50);
        continue;
      }
      t.taken = true;
      await DO[t.k](t, a);
      t.done = true;
    }
  }

  function rulers() {
    const W = screen.clientWidth;
    const H = screen.clientHeight;
    const step = W > 400 ? 50 : 40;
    const x = div("sw-ruler sw-ruler--x", layer as HTMLElement);
    const y = div("sw-ruler sw-ruler--y", layer as HTMLElement);
    for (let v = step; v < W; v += step)
      x.insertAdjacentHTML("beforeend", `<span style="left:${v + 2}px">${v}</span>`);
    for (let v = step; v < H; v += step)
      y.insertAdjacentHTML("beforeend", `<span style="top:${v + 2}px">${v}</span>`);
  }

  async function run() {
    if (running || dead) return;
    running = true;
    done = false;
    layer?.remove();
    layer = div("sw-layer", screen);
    layer.setAttribute("aria-hidden", "true");
    layer.style.cssText = `--cs:${cursor}px;--rs:${ruler}px;--bf:${badge}px`;
    onStart?.();
    // o conteúdo some com fade antes de a reconstrução começar
    const fo = root!.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 260,
      fill: "forwards",
    });
    await fo.finished;
    const tasks = build();
    fo.cancel();
    rulers();
    const W = screen.clientWidth;
    const H = screen.clientHeight;
    const logo = root!.querySelector<HTMLElement>("[data-logo]");
    const lg = logo ? rel(logo) : { x: W / 2, y: H / 2, w: 0, h: 0 };
    const cx = lg.x + lg.w / 2;
    const cy = lg.y + lg.h / 2;
    A = Array.from({ length: N }, (_, i) => {
      const el = div("sw-cur", layer as HTMLElement);
      el.innerHTML = "<svg viewBox='0 0 24 24'></svg>";
      const a: Agent = {
        el,
        svg: el.firstChild as SVGSVGElement,
        c: COLORS[i % COLORS.length],
        s: "",
        x: Math.random() * W,
        y: H + 20,
        tx: null,
        ty: 0,
        lag: 0.1 + i * 0.015,
      };
      shape(a, "arrow");
      return a;
    });
    kick();
    await Promise.all(
      A.map((a, i) => {
        const ang = (i / N) * Math.PI * 2;
        const rr = cursor * 1.4 + Math.random() * cursor;
        return sleep(i * 60).then(() => moveTo(a, cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * 0.7));
      }),
    );
    await sleep(350); // reunidos ao redor do logo
    await Promise.all(A.map((a) => worker(a, tasks)));
    if (layer) [...layer.querySelectorAll<HTMLElement>(".sw-ruler, .sw-guide")].forEach((el) => void fadeOut(el));
    layer?.classList.add("is-idle");
    running = false;
    done = true;
    onDone?.();
  }

  /* depois de pronto: os cursores seguem o mouse sobre o mockup */
  const onMove = (e: PointerEvent) => {
    if (!done || !layer) return;
    const c = screen.getBoundingClientRect();
    hover = { x: e.clientX - c.left, y: e.clientY - c.top };
    layer.classList.remove("is-idle");
    A.forEach((a, i) => {
      const ang = (i / A.length) * Math.PI * 2;
      const rr = cursor * (1.2 + (i % 3) * 0.5);
      a.tx = hover!.x + Math.cos(ang) * rr;
      a.ty = hover!.y + Math.sin(ang) * rr;
      a.lag = 0.06 + i * 0.02;
    });
    kick();
  };
  const onLeave = () => {
    if (!done) return;
    hover = null;
    layer?.classList.add("is-idle");
  };
  screen.addEventListener("pointermove", onMove);
  screen.addEventListener("pointerleave", onLeave);

  let io: IntersectionObserver | null = null;
  let startT = 0;
  if (auto) {
    io = new IntersectionObserver(
      (es) => {
        // espera a pessoa parar aqui; passando rápido, rodaria fora da tela
        window.clearTimeout(startT);
        if (!es.at(-1)?.isIntersecting) return;
        startT = window.setTimeout(() => {
          io?.disconnect();
          void run();
        }, 250);
      },
      { threshold: 0.5 },
    );
    io.observe(screen);
  }

  function destroy() {
    dead = true;
    running = false;
    hover = null;
    if (raf) cancelAnimationFrame(raf);
    io?.disconnect();
    window.clearTimeout(startT);
    screen.removeEventListener("pointermove", onMove);
    screen.removeEventListener("pointerleave", onLeave);
    layer?.remove();
  }

  return { run, destroy };
}
