/** Física do mascote: funções puras, em coordenadas da tela. `y` é sempre a altura dos pés. */

export const CONFIG = {
  walkSpeed: 90,
  accel: 900,
  jumpHeight: 60,
  gravityUp: 2600,
  gravityDown: 5000,
  maxFall: 1400,
  fastScroll: 1500,
  scrollStopMs: 100,
  dropHeight: 160,
  landMs: 180,
  glideMs: 900,
  glideTilt: 6,
  glideFollow: 12,
  minSurface: 80,
  jumpReach: 140,
  jumpClearance: 8,
  stepMs: 1000 / 60,
  maxFrameMs: 100,
  zoneCheckMs: 250,
  layoutMs: 100,
  /** Depois que a página para, ainda acompanha o piso: as seções entram animadas. */
  followMs: 1000,
  fadeMs: 120,
  strollMinMs: 1200,
  strollMaxMs: 3000,
  strollMax: 220,
  /** Parado (celular e movimento reduzido): largura do canto em que ele pode ficar. */
  cornerReach: 96,
  cornerGap: 8,
  /** Encolhimento da tela, com um campo em foco, que indica teclado virtual aberto. */
  keyboardMin: 120,
  width: 42,
  height: 48,
} as const;

export interface Rect {
  l: number;
  r: number;
  t: number;
  b: number;
}
export interface Surface {
  l: number;
  r: number;
  t: number;
}
export interface View {
  w: number;
  h: number;
  /** Onde termina o menu fixo. */
  top: number;
}
export interface Size {
  w: number;
  h: number;
}
export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
/** Faixa em que o centro do corpo pode ficar. */
export type Span = [from: number, to: number];

export interface Spot<S extends Surface> {
  /** null = borda inferior da tela. */
  surface: S | null;
  x: number;
  y: number;
}

/** Quantos passos fixos cabem neste quadro, e o que sobra para o próximo. */
export function takeSteps(acc: number, frameMs: number): { steps: number; acc: number } {
  const total = acc + Math.min(Math.max(frameMs, 0), CONFIG.maxFrameMs);
  const steps = Math.floor(total / CONFIG.stepMs + 1e-6);
  return { steps, acc: total - steps * CONFIG.stepMs };
}

/** Um passo no ar. Para exatamente no chão, sem atravessar. */
export function airStep(body: Body, floorY: number): { body: Body; landed: boolean } {
  const dt = CONFIG.stepMs / 1000;
  const g = body.vy < 0 ? CONFIG.gravityUp : CONFIG.gravityDown;
  const vy = Math.min(body.vy + g * dt, CONFIG.maxFall);
  const y = body.y + ((body.vy + vy) / 2) * dt;
  const x = body.x + body.vx * dt;
  if (vy >= 0 && y >= floorY) return { body: { x, y: floorY, vx: 0, vy: 0 }, landed: true };
  return { body: { x, y, vx: body.vx, vy }, landed: false };
}

/** Um passo andando, com aceleração e freada. */
export function walkStep(body: Body, targetX: number): { body: Body; arrived: boolean } {
  const dt = CONFIG.stepMs / 1000;
  const dist = targetX - body.x;
  const want = Math.sign(dist) * Math.min(CONFIG.walkSpeed, Math.sqrt(2 * CONFIG.accel * Math.abs(dist)));
  const change = Math.max(-CONFIG.accel * dt, Math.min(CONFIG.accel * dt, want - body.vx));
  const vx = body.vx + change;
  const x = body.x + vx * dt;
  if (Math.abs(targetX - x) < 0.5 || Math.sign(targetX - x) !== Math.sign(dist))
    return { body: { ...body, x: targetX, vx: 0 }, arrived: true };
  return { body: { ...body, x, vx }, arrived: false };
}

/** Velocidade inicial para pular até um ponto. */
export function launch(body: Body, to: { x: number; y: number }): Body {
  const vy = -Math.sqrt(2 * CONFIG.gravityUp * CONFIG.jumpHeight);
  const up = -vy / CONFIG.gravityUp;
  const down = Math.sqrt((2 * Math.max(0, CONFIG.jumpHeight + to.y - body.y)) / CONFIG.gravityDown);
  return { ...body, vy, vx: (to.x - body.x) / (up + down) };
}

/** Trechos em que ele cabe em pé na altura `y`, sem encostar em nenhuma zona proibida. */
export function freeSpans(l: number, r: number, y: number, size: Size, zones: Rect[]): Span[] {
  const half = size.w / 2;
  let spans: Span[] = [[l + half, r - half]];
  for (const z of zones) {
    if (z.t >= y || z.b <= y - size.h) continue;
    const from = z.l - half;
    const to = z.r + half;
    spans = spans.flatMap(([a, b]): Span[] =>
      to <= a || from >= b
        ? [[a, b]]
        : [
            [a, from],
            [to, b],
          ],
    );
  }
  return spans.filter(([a, b]) => b >= a);
}

/** Ponto livre mais próximo de `x`. */
export function nearestX(spans: Span[], x: number): number | null {
  let best: number | null = null;
  for (const [a, b] of spans) {
    const near = Math.max(a, Math.min(b, x));
    if (best === null || Math.abs(near - x) < Math.abs(best - x)) best = near;
  }
  return best;
}

/** Tem largura visível, fica abaixo do menu e sobra altura para o corpo inteiro? */
export function isStandable(s: Surface, view: View, size: Size): boolean {
  const visible = Math.min(s.r, view.w) - Math.max(s.l, 0);
  return visible >= CONFIG.minSurface && s.t - size.h >= view.top && s.t <= view.h;
}

/** Canto inferior livre para ficar parado. Mantém o lugar atual se puder; prefere a direita. */
export function pickCorner(x: number | null, view: View, size: Size, zones: Rect[]): number | null {
  const { cornerGap: gap, cornerReach: reach } = CONFIG;
  const right = freeSpans(view.w - reach, view.w - gap, view.h, size, zones);
  const left = freeSpans(gap, reach, view.h, size, zones);
  if (x !== null && nearestX([...right, ...left], x) === x) return x;
  return nearestX(right, view.w) ?? nearestX(left, 0);
}

/** Superfície mais próxima na horizontal; em empate, a mais baixa. Sem nenhuma, a borda da tela. */
export function pickSpot<S extends Surface>(surfaces: S[], x: number, view: View, size: Size, zones: Rect[]): Spot<S> | null {
  let best: Spot<S> | null = null;
  for (const surface of surfaces) {
    if (!isStandable(surface, view, size)) continue;
    const near = nearestX(freeSpans(Math.max(0, surface.l), Math.min(view.w, surface.r), surface.t, size, zones), x);
    if (near === null) continue;
    const diff = best ? Math.abs(near - x) - Math.abs(best.x - x) : -Infinity;
    if (diff < -1 || (diff <= 1 && best && surface.t > best.y)) best = { surface, x: near, y: surface.t };
  }
  if (best) return best;
  const edge = nearestX(freeSpans(0, view.w, view.h, size, zones), x);
  return edge === null ? null : { surface: null, x: edge, y: view.h };
}
