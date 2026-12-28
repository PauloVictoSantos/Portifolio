"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const Mascot = dynamic(() => import("./mascot").then((m) => m.Mascot), { ssr: false });

/** Baixa o mascote só depois que a página carregou, para não disputar com o conteúdo. */
export function MascotLoader() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let timer = 0;
    const start = () => {
      timer = window.setTimeout(() => setReady(true), 300);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      window.clearTimeout(timer);
    };
  }, []);

  return ready ? <Mascot /> : null;
}
