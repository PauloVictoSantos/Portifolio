"use client";

import { SITE } from "@/content/site";
import { useLang } from "@/lib/i18n";

export function SiteFooter() {
  const { t } = useLang();
  return (
    <footer className="foot">
      <div className="container">
        <span className="pf-label">
          © 2026 {SITE.author} · <span>{t("foot.made")}</span>
        </span>
        <a className="pf-label" href="#inicio">
          {t("foot.top")}
        </a>
      </div>
    </footer>
  );
}
