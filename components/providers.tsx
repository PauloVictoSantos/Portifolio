"use client";

import { useEffect, type ReactNode } from "react";
import { LangProvider, useLang } from "@/lib/i18n";
import { Toaster } from "@/components/ui/toaster";

const TAKEOVER = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

/**
 * Link direto (/#projetos): a página muda de altura enquanto carrega e a seção
 * sai do lugar. Realinha até a página assentar ou a pessoa começar a navegar.
 */
function HashAlign() {
  useEffect(() => {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    // recarregar ou voltar: o navegador já devolve a posição em que a pessoa estava
    if (!location.hash || (nav && nav.type !== "navigate")) return;
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;

    const align = () => target.scrollIntoView({ behavior: "instant", block: "start" });
    const ro = new ResizeObserver(align);
    let timer = 0;
    const stop = () => {
      ro.disconnect();
      window.removeEventListener("load", settle);
      TAKEOVER.forEach((type) => window.removeEventListener(type, stop));
      window.clearTimeout(timer);
    };
    const settle = () => {
      timer = window.setTimeout(stop, 2500);
    };

    ro.observe(document.body);
    TAKEOVER.forEach((type) => window.addEventListener(type, stop, { passive: true }));
    if (document.readyState === "complete") settle();
    else window.addEventListener("load", settle, { once: true });
    return stop;
  }, []);
  return null;
}

function SkipLink() {
  const { t } = useLang();
  return (
    <a className="fixed -top-[100px] left-4 z-[calc(var(--z-nav)+10)] rounded-full bg-ink px-5 py-3 text-sm/none font-bold text-bg transition-[top] duration-(--dur-fast) ease-standard focus-visible:top-4" href="#conteudo">
      {t("skip")}
    </a>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <LangProvider>
      <SkipLink />
      <HashAlign />
      {children}
      <Toaster />
    </LangProvider>
  );
}
