/**
 * Depuração do mascote, só em desenvolvimento: abra o site com ?mascote=debug.
 * Linhas: verde = piso atual, azul = superfície ativa. Vermelho = zonas proibidas.
 */

import type { Body, Rect, Surface } from "./physics.ts";

interface DebugFrame extends Body {
  surfaces: Array<Surface & { el: HTMLElement }>;
  zones: Rect[];
  floor: HTMLElement | null;
  state: string;
}

function nameOf(el: Element): string {
  const project = el.closest(".pf-project")?.querySelector("h3")?.textContent;
  return [el.closest("section")?.id, project ?? el.getAttribute("data-mascot-surface")].filter(Boolean).join(" / ");
}

export function createMascotDebug(root: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;z-index:2000;pointer-events:none";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  function label(text: string, x: number, y: number, color: string) {
    if (!ctx) return;
    const w = ctx.measureText(text).width + 8;
    const left = Math.max(0, Math.min(innerWidth - w, x));
    const top = Math.max(0, Math.min(innerHeight - 16, y));
    ctx.fillStyle = "#000";
    ctx.fillRect(left, top, w, 16);
    ctx.fillStyle = color;
    ctx.fillText(text, left + 4, top + 12);
  }

  return {
    draw({ surfaces, zones, floor, state, x, y }: DebugFrame) {
      if (!ctx) return;
      if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
        canvas.width = innerWidth;
        canvas.height = innerHeight;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = "700 11px monospace";
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(248,113,113,.6)";
      for (const z of zones) ctx.strokeRect(z.l, z.t, z.r - z.l, z.b - z.t);
      for (const s of surfaces) {
        if (s.t < 0 || s.t > innerHeight) continue;
        const color = s.el === floor ? "#4ade80" : "#38bdf8";
        ctx.fillStyle = color;
        ctx.fillRect(s.l, s.t - 1, s.r - s.l, s.el === floor ? 3 : 2);
        label(nameOf(s.el), s.l, s.t - 17, color);
      }
      const floorName = floor ? nameOf(floor) : "borda da tela";
      label(`${state} | ${floorName}`, x - 60, y - 70, "#fde047");
      root.dataset.mascotFloor = floorName;
    },
    destroy() {
      canvas.remove();
    },
  };
}
