"use client";

import { useSyncExternalStore } from "react";
import { useLang } from "@/lib/i18n";
import { termAt } from "@/lib/term";

const HOUR = 3_600_000;
function subscribe(onChange: () => void): () => void {
  const id = window.setInterval(onChange, HOUR);
  return () => window.clearInterval(id);
}

/** Curso + período. O período só aparece no navegador, para a página estática não envelhecer. */
export function CourseTerm() {
  const { t, lang } = useLang();
  const term = useSyncExternalStore<number | null>(
    subscribe,
    () => termAt(new Date()),
    () => null,
  );
  return (
    <>
      {t("edu.course")}
      {term ? ` · ${lang === "en" ? `${term}th term` : `${term}º período`}` : null}
    </>
  );
}
