"use client";

import { useEffect, type ReactNode } from "react";
import { LangProvider, useLang } from "@/lib/i18n";
import { ScrollTrigger } from "@/lib/gsap";
import { Toaster } from "@/components/ui/toaster";

/** Recalcula os ScrollTriggers quando fontes e imagens terminam de carregar. */
function ScrollRefresh() {
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    if (document.readyState === "complete") refresh();
    else window.addEventListener("load", refresh, { once: true });
    return () => window.removeEventListener("load", refresh);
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
      <ScrollRefresh />
      {children}
      <Toaster />
    </LangProvider>
  );
}
