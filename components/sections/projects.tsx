"use client";

import dynamic from "next/dynamic";
import { Fragment, useEffect, useRef, useState } from "react";
import { PROJECTS, type Project } from "@/content/projects";
import { useLang } from "@/lib/i18n";
import { Reveal } from "@/components/interactions/reveal";
import { Carousel } from "@/components/ui/carousel";
import { ProjectLinks } from "@/components/ui/project-links";
import { translateTech } from "@/content/skills";
import { btn, chip, chips, container, eyebrow, label, projectTitle, secDesc, secHead, secTitle, section } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

// só é baixado quando alguém abre as telas
const ProjectDialog = dynamic(() => import("@/components/ui/project-dialog").then((m) => m.ProjectDialog), { ssr: false });

const CARD = cn(
  // ganchos da animação de pilha e do mascote (só o card da frente é piso)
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

const STACK_QUERY = "(prefers-reduced-motion: no-preference) and (min-width: 768px)";

export function Projects() {
  const { t, lang } = useLang();
  const stackRef = useRef<HTMLDivElement>(null);
  const [openProject, setOpenProject] = useState<{ project: Project; start: number } | null>(null);

  // pilha: o cartão para quando aparece inteiro; depois encolhe e escurece enquanto o próximo passa por cima
  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) return;
    let alive = true;
    let mm: gsap.MatchMedia | undefined;

    const setup = async () => {
      const { gsap, ScrollTrigger } = await import("@/lib/gsap");
      if (!alive) return;
      mm = gsap.matchMedia();
      mm.add(STACK_QUERY, () => {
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
    };

    // o GSAP só é baixado depois que a página carregou, e nunca no celular ou com movimento reduzido
    const wide = window.matchMedia(STACK_QUERY);
    const start = () => {
      if (!wide.matches || mm || document.readyState !== "complete") return;
      wide.removeEventListener("change", start);
      void setup();
    };
    start();
    window.addEventListener("load", start, { once: true });
    wide.addEventListener("change", start);
    return () => {
      alive = false;
      window.removeEventListener("load", start);
      wide.removeEventListener("change", start);
      mm?.revert();
    };
  }, []);

  return (
    <section className={section} id="projetos">
      <div className={container}>
        <Reveal className={secHead}>
          <span className={eyebrow}>{t("proj.eyebrow")}</span>
          <h2 className={secTitle}>{t("proj.title")}</h2>
          <p className={secDesc}>{t("proj.desc")}</p>
        </Reveal>

        <div className="relative" ref={stackRef}>
          {PROJECTS.map((p, i) => (
            <Fragment key={p.name}>
            {/* destino dos links: fora do cartão, que muda de lugar ao fixar */}
            <div id={`projeto-${p.id}`} />
            <article className={CARD} data-mascot-surface="card">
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
