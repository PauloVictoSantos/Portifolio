"use client";

import { SITE } from "@/content/site";
import { useLang } from "@/lib/i18n";
import { container, label } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

export function SiteFooter() {
  const { t } = useLang();
  return (
    <footer data-mascot-surface="rodapé" className="foot border-t border-border pt-10 pb-24 text-ink-subtle">
      <div className={cn(container, "flex flex-wrap justify-between gap-4")}>
        <span className={label}>
          © 2026 {SITE.author} · <span>{t("foot.made")}</span>
        </span>
        <a className={cn(label, "text-ink-muted")} href="#inicio">
          {t("foot.top")}
        </a>
      </div>
    </footer>
  );
}
