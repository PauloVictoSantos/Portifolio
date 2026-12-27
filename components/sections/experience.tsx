"use client";

import { useLang } from "@/lib/i18n";
import { SectionHead } from "@/components/sections/section-head";
import { Reveal } from "@/components/interactions/reveal";
import { CourseTerm } from "@/components/ui/course-term";
import { container, grid12, label, section } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

const ITEM = cn(grid12, "gap-y-3 border-t border-border py-8");
const WHEN = cn(label, "col-[1/5] max-w-[62ch] pt-1.5 text-[13px]/5 text-accent-ink max-lg:col-span-full");
const BODY = "col-[5/13] max-lg:col-span-full";
const TITLE = "mb-2 text-2xl font-bold tracking-[-.01em]";
const TEXT = "max-w-[62ch] text-base/6.5";

export function Experience() {
  const { t } = useLang();
  return (
    <section className={section} id="experiencia">
      <div className={container}>
        <SectionHead eyebrow={t("xp.eyebrow")} title={t("xp.title")} desc={t("xp.desc")} />
        <Reveal>
          <article className={ITEM}>
            <p className={WHEN}>{t("xp.now")}</p>
            <div className={BODY}>
              <h3 className={TITLE}>{t("xp.tax")}</h3>
              <p className={TEXT}>{t("xp.taxText")}</p>
            </div>
          </article>
          <article className={ITEM}>
            <p className={WHEN}>{t("xp.embDate")}</p>
            <div className={BODY}>
              <h3 className={TITLE}>{t("xp.emb")}</h3>
              <p className={cn(TEXT, "text-ink-muted")}>{t("xp.embPlace")}</p>
              <ul className="mt-3 list-disc pl-5">
                <li className={TEXT}>{t("xp.emb1")}</li>
                <li className={TEXT}>{t("xp.emb2")}</li>
                <li className={TEXT}>{t("xp.emb3")}</li>
              </ul>
            </div>
          </article>
          <article className={ITEM}>
            <p className={WHEN}>{t("edu.date")}</p>
            <div className={BODY}>
              <h3 className={TITLE}>
                <CourseTerm />
              </h3>
              <p className={TEXT}>{t("edu.school")}</p>
            </div>
          </article>
        </Reveal>
      </div>
    </section>
  );
}
