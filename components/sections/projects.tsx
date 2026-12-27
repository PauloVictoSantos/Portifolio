"use client";

import Image from "next/image";
import { useMemo, useRef, useState, type CSSProperties } from "react";
import { PROJECTS } from "@/content/projects";
import { SKILL_ICONS } from "@/content/skill-icons";
import { useLang } from "@/lib/i18n";
import { gsap, useGSAP, MOTION_OK } from "@/lib/gsap";
import { Reveal } from "@/components/interactions/reveal";
import { GooeyInput } from "@/components/ui/gooey-input";
import { IconCode, IconExt } from "@/components/ui/icons";

/* Ícone real (Devicon) de cada tecnologia dos chips; sem entrada = monograma do design. */
const TECH_ICON: Record<string, { ic: string; mono?: boolean }> = {
  TypeScript: { ic: "typescript" },
  React: { ic: "react" },
  "Node.js": { ic: "node" },
  Python: { ic: "python" },
  "C++": { ic: "cplusplus" },
  Git: { ic: "git" },
  "Next.js": { ic: "next", mono: true },
  PostgreSQL: { ic: "pg" },
  Jest: { ic: "jest" },
  Docker: { ic: "docker" },
};

export function Projects() {
  const { t, lang } = useLang();
  const [query, setQuery] = useState("");
  const stackRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PROJECTS;
    return PROJECTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.tag[lang].toLowerCase().includes(q) ||
        p.skills.some(([, full]) => full.toLowerCase().includes(q)),
    );
  }, [query, lang]);

  // empilhamento sticky: cada card encolhe e escurece conforme o próximo sobe
  useGSAP(
    () => {
      const stack = stackRef.current;
      if (!stack) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const cards = gsap.utils.toArray<HTMLElement>(".stack__card", stack);
        cards.forEach((card, i) => {
          const next = cards[i + 1];
          if (!next) return;
          gsap.to(card, {
            scale: 0.94,
            ease: "none",
            scrollTrigger: {
              trigger: next,
              start: () => `top ${parseFloat(getComputedStyle(next).top) + card.offsetHeight}`,
              end: () => `top ${parseFloat(getComputedStyle(next).top)}`,
              scrub: true,
              invalidateOnRefresh: true,
              onUpdate: (self) => card.style.setProperty("--p", self.progress.toFixed(3)),
            },
          });
        });
      });
    },
    // a chave cobre trocas de conjunto com a mesma contagem (ex.: filtros diferentes com 2 resultados)
    { scope: stackRef, dependencies: [filtered.map((p) => p.name).join("|")], revertOnUpdate: true },
  );

  return (
    <section className="sec" id="projetos">
      <div className="container">
        <Reveal className="sec-head">
          <span className="eyebrow pf-label">{t("proj.eyebrow")}</span>
          <h2 className="sec-title">{t("proj.title")}</h2>
          <p className="sec-desc">{t("proj.desc")}</p>
          <div className="proj-filter" role="search" aria-label={t("proj.searchLabel")}>
            <GooeyInput
              placeholder={t("proj.search")}
              ariaLabel={t("proj.searchLabel")}
              collapsedWidth={132}
              expandedWidth={240}
              onValueChange={setQuery}
            />
          </div>
        </Reveal>

        <div className="stack" ref={stackRef}>
          {filtered.length === 0 ? (
            <p className="proj-empty" role="status">
              {t("proj.empty")}
            </p>
          ) : null}
          {filtered.map((p, i) => (
            <article
              key={p.name}
              className="pf-project stack__card"
              style={{ "--i": i } as CSSProperties}
            >
              <div className={`pf-project__media proj-media${p.img ? "" : " pf-ph"}`}>
                {p.img ? (
                  <Image
                    src={p.img}
                    alt={`Captura de tela do projeto ${p.name}`}
                    fill
                    sizes="(max-width: 767px) 100vw, 1200px"
                  />
                ) : (
                  <>
                    <span className="pf-ph__label">{t("proj.ph")}</span>
                    <b aria-hidden="true">{p.name}</b>
                  </>
                )}
              </div>
              <div className="pf-project__body">
                <div>
                  <div className="pf-project__num pf-label">
                    {String(i + 1).padStart(2, "0")} / {p.tag[lang]}
                  </div>
                  <h3 className="pf-project__title">{p.name}</h3>
                  <p className="pf-project__desc">{p.desc[lang]}</p>
                  <div className="pf-project__actions">
                    {p.demo ? (
                      <a
                        className="pf-btn pf-btn--primary pf-btn--sm"
                        href={p.demo}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {t("proj.demo")} <IconExt />
                      </a>
                    ) : (
                      <span className="pf-btn pf-btn--soon pf-btn--sm" aria-disabled="true">
                        {t("proj.soon")}
                      </span>
                    )}
                    {p.repo ? (
                      <a
                        className="pf-btn pf-btn--secondary pf-btn--sm"
                        href={p.repo}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <IconCode /> {t("proj.repo")}
                      </a>
                    ) : null}
                  </div>
                </div>
                <div className="pf-project__skills">
                  {p.skills.map(([mono, full]) => {
                    const icon = TECH_ICON[full];
                    return (
                      <span
                        key={full}
                        className="pf-tech"
                        tabIndex={0}
                        data-tip={full}
                        aria-label={full}
                        role="img"
                      >
                        {icon ? (
                          // eslint-disable-next-line @next/next/no-img-element -- data URI minúsculo embutido
                          <img
                            src={SKILL_ICONS[icon.ic]}
                            alt=""
                            className={icon.mono ? "pf-ico-mono" : undefined}
                          />
                        ) : (
                          mono
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
