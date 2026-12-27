"use client";

import { useEffect } from "react";
import Link from "next/link";
import { SITE } from "@/content/site";
import { useLang } from "@/lib/i18n";
import { Sprite } from "@/components/ui/sprite";
import { btn, container, secTitle } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

export function NotFoundMessage() {
  const { t } = useLang();
  useEffect(() => {
    document.title = `${t("nf.title")} | ${SITE.author}`;
  }, [t]);

  return (
    <main id="conteudo" className={cn(container, "flex min-h-svh flex-col items-start justify-center gap-6 py-24")}>
      <div aria-hidden="true">
        <div className="ml-4">
          <Sprite width={63} height={72} />
        </div>
        <p className="text-[clamp(120px,28vw,320px)]/[.8] font-black tracking-[-.055em] text-accent-ink">404</p>
      </div>
      <h1 className={secTitle}>{t("nf.title")}</h1>
      <p className="text-lg/7 text-ink-muted">{t("nf.desc")}</p>
      <Link className={btn("primary")} href="/">
        {t("nf.home")}
      </Link>
    </main>
  );
}
