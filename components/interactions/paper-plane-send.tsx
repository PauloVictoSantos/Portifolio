"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { IconCheck, IconPlane } from "@/components/ui/icons";

export type SendStatus = "idle" | "pending" | "sent" | "error";

interface PaperPlaneSendProps {
  status: SendStatus;
  labelSend: string;
  labelSending: string;
  labelSent: string;
  labelRetry: string;
}

function readMs(name: string): number {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
}

/**
 * Botão de envio com aviãozinho de papel (equivalente ao Aceternity Paper Plane Send),
 * com o visual do design. A animação do avião dispara somente quando status vira "sent".
 */
export function PaperPlaneSend({
  status,
  labelSend,
  labelSending,
  labelSent,
  labelRetry,
}: PaperPlaneSendProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const planeRef = useRef<SVGSVGElement>(null);
  const [rawPhase, setPhase] = useState<"rest" | "flying" | "done">("rest");
  const [prevSent, setPrevSent] = useState(false);
  const reduced = useReducedMotion();

  // ajuste de estado derivado durante o render (padrão sancionado pelo React)
  const sentNow = status === "sent";
  if (sentNow !== prevSent) {
    setPrevSent(sentNow);
    if (sentNow) setPhase(reduced ? "done" : "flying");
  }
  const phase = sentNow ? rawPhase : "rest";

  useEffect(() => {
    if (status !== "sent" || reduced) return;
    const cleanupFly = flyPlane(planeRef.current);
    const t = window.setTimeout(() => setPhase("done"), readMs("--dur-slower"));
    return () => {
      window.clearTimeout(t);
      cleanupFly();
    };
  }, [status, reduced]);

  const label =
    status === "pending" ? labelSending : status === "error" ? labelRetry : labelSend;

  return (
    <button
      ref={btnRef}
      className={`pf-btn pf-btn--primary pf-send${phase === "flying" ? " is-sending" : ""}${phase === "done" ? " is-sending is-sent" : ""}`}
      type="submit"
      disabled={status === "pending" || status === "sent"}
      aria-busy={status === "pending"}
    >
      <span className="pf-send__label">
        <span className="pf-send__text">{label}</span>
        <IconPlane ref={planeRef} className="pf-send__plane" />
      </span>
      <span className="pf-send__done">
        <IconCheck /> <span>{labelSent}</span>
      </span>
    </button>
  );
}

/** Avião que sai voando pela tela, com rastro de pontos (WAAPI, nativo). */
function flyPlane(source: SVGSVGElement | null): () => void {
  if (!source) return () => undefined;
  const src = source.getBoundingClientRect();
  const fly = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  fly.setAttribute("viewBox", "0 0 24 24");
  fly.setAttribute("class", "pf-ico fly-plane");
  fly.setAttribute("aria-hidden", "true");
  fly.innerHTML = source.innerHTML;
  fly.style.left = `${src.left}px`;
  fly.style.top = `${src.top}px`;
  document.body.appendChild(fly);

  const dur = readMs("--dur-slower") * 1.6;
  const ease =
    getComputedStyle(document.documentElement).getPropertyValue("--ease-in").trim() ||
    "ease-in";
  const anim = fly.animate(
    [
      { transform: "translate(0,0) rotate(0deg) scale(1)" },
      { transform: "translate(40px,-30px) rotate(-12deg) scale(1.3)", offset: 0.25 },
      { transform: "translate(90px,-10px) rotate(14deg) scale(1.4)", offset: 0.5 },
      {
        transform: `translate(${Math.min(window.innerWidth - src.left, 520)}px,-320px) rotate(-30deg) scale(.7)`,
        opacity: 0,
      },
    ],
    { duration: dur, easing: ease, fill: "forwards" },
  );

  const trail = window.setInterval(() => {
    const r = fly.getBoundingClientRect();
    const d = document.createElement("span");
    d.className = "pf-trail";
    d.style.position = "fixed";
    d.style.left = `${r.left + r.width / 2}px`;
    d.style.top = `${r.top + r.height / 2}px`;
    d.style.zIndex = "1200";
    document.body.appendChild(d);
    d.animate(
      [
        { opacity: 0.9, transform: "scale(1)" },
        { opacity: 0, transform: "scale(.2)" },
      ],
      { duration: 700, fill: "forwards" },
    ).onfinish = () => d.remove();
  }, 40);

  const finish = () => {
    window.clearInterval(trail);
    fly.remove();
  };
  anim.onfinish = finish;
  return finish;
}
