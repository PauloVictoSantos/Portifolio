"use client";

import { Fragment, useMemo, useRef, useState } from "react";
import { PROJECTS, type Project } from "@/content/projects";
import { useLang } from "@/lib/i18n";
import { gsap, useGSAP, MOTION_OK, ScrollTrigger } from "@/lib/gsap";
import { Reveal } from "@/components/interactions/reveal";
import { Carousel } from "@/components/ui/carousel";
import { GooeyInput } from "@/components/ui/gooey-input";
import { ProjectDialog } from "@/components/ui/project-dialog";
import { ProjectLinks } from "@/components/ui/project-links";
import { translateTech } from "@/content/skills";
import { btn, chip, chips, container, eyebrow, label, projectTitle, secDesc, secHead, secTitle, section } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

const CARD = cn(
  // ganchos do mascote e da animação de pilha
  "pf-project stack__card",
  // --pin vem do JS; sem ele (celular ou movimento reduzido) o cartão só rola
  "relative grid origin-top gap-6 rounded-xl border border-border bg-surface-1 p-4 text-ink shadow-stack not-last:mb-32 md:motion-safe:sticky md:motion-safe:top-(--pin,auto) md:motion-safe:not-last:mb-[max(128px,45svh)]",
  // véu que escurece o cartão conforme o próximo sobe (--p vem do GSAP)
  "after:pointer-events-none after:absolute after:-inset-px after:rounded-[inherit] after:bg-(--gray-900) after:opacity-[calc(var(--p,0)*.6)]",
  "max-md:gap-4 max-md:rounded-lg max-md:p-3 max-md:not-last:mb-16",
);
/* a tela aparece inteira; só é cortada embaixo quando passaria da altura da janela */
const COVER =
  "max-h-[max(320px,calc(100svh-112px))] w-full max-md:max-h-none";
const TERM = cn(label, "text-ink-subtle");
const DETAIL = "mt-1 mb-3 text-[15px]/5.5";

export function Projects() {
  const { t, lang } = useLang();
  const [query, setQuery] = useState("");
  const stackRef = useRef<HTMLDivElement>(null);
  const [openProject, setOpenProject] = useState<{ project: Project; start: number } | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PROJECTS;
    return PROJECTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.tag[lang].toLowerCase().includes(q) ||
        p.tech.some((x) => x.toLowerCase().includes(q)),
    );
  }, [query, lang]);

  // pilha: o cartão para quando aparece inteiro; depois encolhe e escurece enquanto o próximo passa por cima
  useGSAP(
    () => {
      const stack = stackRef.current;
      if (!stack) return;
      const mm = gsap.matchMedia();
      mm.add(`${MOTION_OK} and (min-width: 768px)`, () => {
        const cards = gsap.utils.toArray<HTMLElement>(".stack__card", stack);
        // cartão mais alto que a janela para com a base visível, para dar para ler tudo
        const pinOf = (i: number) =>
          Math.min(88 + i * 14, window.innerHeight - cards[i].offsetHeight - 24);
        const setPins = () =>
          cards.forEach((card, i) => card.style.setProperty("--pin", `${pinOf(i)}px`));
        setPins();
        ScrollTrigger.addEventListener("refreshInit", setPins);
        cards.slice(0, -1).forEach((card, i) => {
          gsap.to(card, {
            scale: 0.94,
            ease: "none",
            scrollTrigger: {
              trigger: cards[i + 1],
              start: "top bottom",
              end: () => `top ${pinOf(i + 1)}`,
              scrub: true,
              invalidateOnRefresh: true,
              onUpdate: (self) => card.style.setProperty("--p", self.progress.toFixed(3)),
            },
          });
        });
        // troca de idioma muda a altura dos cartões
        let last = stack.offsetHeight;
        const ro = new ResizeObserver(() => {
          if (stack.offsetHeight === last) return;
          last = stack.offsetHeight;
          ScrollTrigger.refresh();
        });
        ro.observe(stack);
        return () => {
          ro.disconnect();
          ScrollTrigger.removeEventListener("refreshInit", setPins);
          cards.forEach((card) => {
            card.style.removeProperty("--pin");
            card.style.removeProperty("--p");
          });
        };
      });
    },
    // a chave cobre trocas de conjunto com a mesma contagem (ex.: filtros diferentes com 2 resultados)
    { scope: stackRef, dependencies: [filtered.map((p) => p.name).join("|")], revertOnUpdate: true },
  );

  return (
    <section className={section} id="projetos">
      <div className={container}>
        <Reveal className={secHead}>
          <span className={eyebrow}>{t("proj.eyebrow")}</span>
          <h2 className={secTitle}>{t("proj.title")}</h2>
          <p className={secDesc}>{t("proj.desc")}</p>
          <div className="col-span-full mt-2" role="search" aria-label={t("proj.searchLabel")}>
            <GooeyInput
              placeholder={t("proj.search")}
              ariaLabel={t("proj.searchLabel")}
              collapsedWidth={132}
              expandedWidth={240}
              onValueChange={setQuery}
            />
          </div>
        </Reveal>

        <div className="relative" ref={stackRef}>
          {filtered.length === 0 ? (
            <p className="py-10 text-base text-ink-muted" role="status">
              {t("proj.empty")}
            </p>
          ) : null}
          {filtered.map((p, i) => (
            <Fragment key={p.name}>
            {/* destino dos links: fora do cartão, que muda de lugar ao fixar */}
            <div id={`projeto-${p.id}`} />
            <article className={CARD}>
              <Carousel
                images={[p.cover, ...p.gallery]}
                label={`${t("proj.screens")}: ${p.name}`}
                sizes="(max-width: 1376px) 100vw, 1280px"
                className={COVER}
                style={{ aspectRatio: `${p.cover.w} / ${p.cover.h}` }}
                fit="cover"
                onOpen={(start) => setOpenProject({ project: p, start })}
              />
              <div className="grid grid-cols-2 items-start gap-6 px-4 pb-4 max-md:grid-cols-1 max-md:gap-4 max-md:px-2 max-md:pb-2">
                <div>
                  <div className={cn(TERM, "mb-2 flex flex-wrap items-center gap-2")}>
                    {String(i + 1).padStart(2, "0")} / {p.tag[lang]}
                    {p.status ? <span className={chip}>{p.status[lang]}</span> : null}
                  </div>
                  <h3 className={cn(projectTitle, "mb-3 max-md:text-[28px]")}>{p.name}</h3>
                  <p className="mb-6 max-w-[56ch] text-base text-ink-muted max-md:mb-4 max-md:text-[15px]/5.5">{p.summary[lang]}</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      className={btn("primary", "sm")}
                      type="button"
                      aria-label={`${t("proj.view")}: ${p.name}`}
                      onClick={() => setOpenProject({ project: p, start: 0 })}
                    >
                      {t("proj.view")}
                    </button>
                    <ProjectLinks project={p} />
                  </div>
                </div>
                <div>
                  <dl className="mb-4">
                    <dt className={TERM}>{t("proj.role")}</dt>
                    <dd className={DETAIL}>{p.role[lang]}</dd>
                  </dl>
                  <ul className={chips} aria-label={t("proj.tech")}>
                    {p.tech.map((x) => (
                      <li key={x} className={chip}>
                        {translateTech(x, lang)}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
            </Fragment>
          ))}
        </div>
      </div>
      {openProject ? <ProjectDialog {...openProject} onClose={() => setOpenProject(null)} /> : null}
    </section>
  );
}
