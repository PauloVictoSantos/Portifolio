import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Eases do projeto — usar somente estas (consistência de personalidade). */
export const EASES = {
  /** Entradas e reveals (desacelera). */
  out: "power3.out",
  /** Movimento em tela / transições contínuas. */
  inOut: "power2.inOut",
  /** Micro-interações lúdicas (overshoot leve). */
  spring: "back.out(1.4)",
} as const;

export const REDUCED = "(prefers-reduced-motion: reduce)";
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

export { gsap, ScrollTrigger, useGSAP };
