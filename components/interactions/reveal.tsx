"use client";

import { useRef, type ElementType, type ReactNode } from "react";
import { gsap, useGSAP, EASES, MOTION_OK, REDUCED } from "@/lib/gsap";

interface RevealProps {
  children: ReactNode;
  className?: string;
  as?: ElementType;
}

/** Entrada padrão das seções: fade + subida curta, disparada pelo scroll (uma vez). */
export function Reveal({ children, className, as: Tag = "div" }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from(el, {
          autoAlpha: 0,
          y: 32,
          duration: 0.7,
          ease: EASES.out,
          scrollTrigger: { trigger: el, start: "top 85%", once: true },
        });
      });
      mm.add(REDUCED, () => {
        gsap.from(el, {
          autoAlpha: 0,
          duration: 0.3,
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
        });
      });
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
