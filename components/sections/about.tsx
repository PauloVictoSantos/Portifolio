"use client";

import { useLang, type I18nKey } from "@/lib/i18n";
import { Reveal } from "@/components/interactions/reveal";
import { SectionHead } from "@/components/sections/section-head";

const FACTS: Array<{ dt: I18nKey; dd: I18nKey }> = [
  { dt: "about.f1t", dd: "about.f1" },
  { dt: "about.f2t", dd: "about.f2" },
  { dt: "about.f3t", dd: "about.f3" },
  { dt: "about.f4t", dd: "about.f4" },
];

export function About() {
  const { t } = useLang();
  return (
    <section className="sec" id="sobre">
      <div className="container">
        <SectionHead eyebrow={t("about.eyebrow")} title={t("about.title")} />
        <Reveal className="about">
          <p
            className="about__lead"
            dangerouslySetInnerHTML={{ __html: t("about.lead") }}
          />
          <dl className="about__facts">
            {FACTS.map((f) => (
              <div key={f.dt}>
                <dt className="pf-label">{t(f.dt)}</dt>
                <dd dangerouslySetInnerHTML={{ __html: t(f.dd) }} />
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
