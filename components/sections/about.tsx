"use client";

import { useLang } from "@/lib/i18n";
import { Reveal } from "@/components/interactions/reveal";
import { SectionHead } from "@/components/sections/section-head";
import { CourseTerm } from "@/components/ui/course-term";
import { container, grid12, label, section } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

const FACT = "grid gap-1 border-t border-border py-4 last:border-b";
const TERM = cn(label, "text-ink-subtle");
const LEAD_NEXT = "text-lg/7 font-normal tracking-normal text-ink-muted";

export function About() {
  const { t } = useLang();
  return (
    <section className={section} id="sobre">
      <div className={container}>
        <SectionHead eyebrow={t("about.eyebrow")} title={t("about.title")} desc={t("about.desc")} />
        <Reveal className={cn(grid12, "items-start gap-y-10")}>
          <div className="col-[1/8] text-[clamp(22px,2.6vw,32px)]/[1.3] font-medium tracking-[-.01em] *:mb-5 max-lg:col-span-full">
            <p>{t("about.p1")}</p>
            <p className={LEAD_NEXT}>{t("about.p2")}</p>
            <p className={LEAD_NEXT}>{t("about.p3")}</p>
          </div>
          <dl className="about__facts col-[8/13] max-lg:col-span-full">
            <div className={FACT}>
              <dt className={TERM}>{t("about.f1t")}</dt>
              <dd>
                <CourseTerm />
                <small className="block text-sm text-ink-muted">{t("edu.school")}</small>
              </dd>
            </div>
            <div className={FACT}>
              <dt className={TERM}>{t("about.f2t")}</dt>
              <dd>{t("about.f2")}</dd>
            </div>
            <div className={FACT}>
              <dt className={TERM}>{t("about.f3t")}</dt>
              <dd>{t("about.f3")}</dd>
            </div>
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
