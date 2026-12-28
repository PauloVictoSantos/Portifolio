"use client";

import { useEffect, useRef, type ElementType, type HTMLAttributes, type ReactNode } from "react";

interface RevealProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  as?: ElementType;
}

/** Entrada padrão das seções: fade + subida curta quando o topo passa de 85% da tela (uma vez). */
export function Reveal({ children, as: Tag = "div", ...rest }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // só opacidade: com visibility a seção sumiria do leitor de tela até a rolagem
    el.style.opacity = "0";
    let anim: Animation | undefined;

    const io = new IntersectionObserver(
      ([entry]) => {
        // também aparece se a página já abriu abaixo daqui
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        io.disconnect();
        el.style.opacity = "";
        anim = el.animate(
          reduced
            ? [{ opacity: 0 }, { opacity: 1 }]
            : [
                { opacity: 0, transform: "translateY(32px)" },
                { opacity: 1, transform: "none" },
              ],
          { duration: reduced ? 300 : 700, easing: "cubic-bezier(.165,.84,.44,1)" },
        );
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      anim?.cancel();
      el.style.opacity = "";
    };
  }, []);

  return (
    <Tag ref={ref} {...rest}>
      {children}
    </Tag>
  );
}
