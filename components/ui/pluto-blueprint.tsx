"use client";

import { useLang, type Lang } from "@/lib/i18n";
import { useReducedMotion } from "@/lib/use-reduced-motion";

type Text = string | Record<Lang, string>;

const ZONES: Array<{ x: number; w: number; name: Text }> = [
  { x: 12, w: 136, name: { pt: "CLIENTES", en: "CLIENTS" } },
  { x: 156, w: 144, name: "RENDER" },
  { x: 314, w: 148, name: { pt: "NÚCLEO DA API", en: "API CORE" } },
  { x: 480, w: 144, name: { pt: "DADOS E SERVIÇOS", en: "DATA & SERVICES" } },
  { x: 628, w: 128, name: { pt: "OPERAÇÃO", en: "OPERATIONS" } },
];

const NODES: Array<{ x: number; y: number; w: number; name: Text; sub: Text; core?: boolean }> = [
  { x: 24, y: 36, w: 112, name: { pt: "CELULAR", en: "PHONE" }, sub: { pt: "navegador", en: "browser" } },
  { x: 24, y: 104, w: 112, name: { pt: "COMPUTADOR", en: "COMPUTER" }, sub: { pt: "navegador", en: "browser" } },
  { x: 168, y: 70, w: 120, name: { pt: "SITE", en: "WEBSITE" }, sub: "Next.js · React" },
  { x: 168, y: 196, w: 120, name: "API", sub: "Fastify · Zod", core: true },
  { x: 326, y: 46, w: 124, name: { pt: "MOTOR", en: "ENGINE" }, sub: { pt: "cálculos testados", en: "tested calculations" } },
  { x: 326, y: 144, w: 124, name: "PLUTÃO", sub: { pt: "agente financeiro", en: "finance agent" } },
  { x: 326, y: 242, w: 124, name: { pt: "SINCRONIA", en: "SYNC" }, sub: { pt: "automática", en: "automatic" } },
  { x: 492, y: 14, w: 120, name: "MONGODB", sub: { pt: "dados principais", en: "main data" } },
  { x: 492, y: 70, w: 120, name: "STRIPE", sub: { pt: "boletos", en: "payment slips" } },
  { x: 492, y: 126, w: 120, name: "SEFAZ", sub: { pt: "cupom fiscal", en: "store receipts" } },
  { x: 492, y: 182, w: 120, name: "GEMINI", sub: { pt: "conversa", en: "conversation" } },
  { x: 492, y: 238, w: 120, name: "PLUGGY", sub: "Open Finance" },
  { x: 640, y: 14, w: 104, name: "BACKUP", sub: { pt: "diário, cifrado", en: "daily, encrypted" } },
  { x: 640, y: 182, w: 104, name: { pt: "TESTES", en: "TESTS" }, sub: "GitHub Actions" },
];

/* conexões conferidas no código do Pluto */
const EDGES = [
  "M136 59 H152 V93 H168",
  "M136 127 H152 V93 H168",
  "M228 116 V196",
  "M288 219 H307 V69 H326",
  "M288 219 H307 V167 H326",
  "M288 219 H307 V265 H326",
  "M288 219 H307 V118 H471 V37 H492",
  "M288 219 H307 V118 H471 V93 H492",
  "M288 219 H307 V118 H471 V149 H492",
  "M450 167 H471 V205 H492",
  "M450 265 H471 V261 H492",
  "M612 37 H640",
  "M692 228 V304 H228 V242",
];

/** Arquitetura real do Pluto, com pacotes que percorrem as conexões. */
export function PlutoBlueprint() {
  const { t, lang } = useLang();
  const reduced = useReducedMotion();
  const tx = (text: Text) => (typeof text === "string" ? text : text[lang]);

  return (
    <div
      className="blueprint relative overflow-x-auto rounded-lg border border-border bg-bg bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[16px_16px]"
      role="group"
      aria-label={t("work.bp")}
      tabIndex={0}
    >
      <div className="blueprint__area">
      <svg viewBox="0 0 760 330" role="img" aria-label={t("work.bpAlt")}>
        {ZONES.map((z) => (
          <g key={z.x}>
            <rect className="zone" x={z.x} y="4" width={z.w} height="322" rx="10" />
            <text className="z-t" x={z.x + 10} y="318">
              {tx(z.name)}
            </text>
          </g>
        ))}
        {EDGES.map((d) => (
          <path key={d} className="edge" d={d} />
        ))}
        {NODES.map((n) => (
          <g key={`${n.x}-${n.y}`} className={n.core ? "node is-core" : "node"}>
            <rect x={n.x} y={n.y} width={n.w} height="46" rx="8" />
            <text className="n-t" x={n.x + 12} y={n.y + 20}>
              {tx(n.name)}
            </text>
            <text className="n-s" x={n.x + 12} y={n.y + 36}>
              {tx(n.sub)}
            </text>
          </g>
        ))}
        {reduced
          ? null
          : EDGES.map((d, i) => (
              <circle key={d} className="pk" r="3">
                <animateMotion path={d} dur={`${2.2 + (i % 4) * 0.45}s`} repeatCount="indefinite" />
              </circle>
            ))}
      </svg>
      </div>
    </div>
  );
}
