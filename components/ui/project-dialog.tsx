"use client";

import { useEffect, useRef } from "react";
import type { Project } from "@/content/projects";
import { translateTech } from "@/content/skills";
import { useLang } from "@/lib/i18n";
import { Carousel } from "@/components/ui/carousel";
import { ProjectLinks } from "@/components/ui/project-links";
import { btn, chip, chips, label, projectTitle } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

const HEADING = cn(label, "mb-3 text-ink-subtle");

/** Todas as telas e a descrição completa em um <dialog> nativo (foco e Esc por conta do navegador). */
export function ProjectDialog({
  project,
  start,
  onClose,
}: {
  project: Project;
  start: number;
  onClose: () => void;
}) {
  const { t, lang } = useLang();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="m-auto max-h-[calc(100dvh-32px)] w-[min(1120px,calc(100vw-32px))] max-w-none overflow-auto overscroll-contain rounded-xl border border-border bg-surface-1 text-ink backdrop:bg-black/70 dark:scheme-dark"
      aria-labelledby="projDialogTitle"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
    >
      <div className="p-6 max-md:p-4">
        <div className="sticky top-0 z-2 -mx-6 -mt-6 mb-4 flex items-center justify-between border-b border-border bg-surface-1 px-6 py-4 max-md:-mx-4 max-md:-mt-4 max-md:px-4 max-md:py-3">
          <h3 className={cn(projectTitle, "text-[28px]/[1.05]")} id="projDialogTitle">
            {project.name}
          </h3>
          <button className={btn("secondary", "sm")} type="button" onClick={() => ref.current?.close()}>
            {t("close")}
          </button>
        </div>

        <Carousel
          images={[project.cover, ...project.gallery]}
          label={`${t("proj.screens")}: ${project.name}`}
          sizes="(max-width: 1120px) 100vw, 1072px"
          className="h-[min(62svh,660px)] max-md:h-[44svh]"
          start={start}
          detailed
        />

        <div className="mt-8 grid grid-cols-[3fr_2fr] gap-10 max-md:grid-cols-1 max-md:gap-8">
          <div>
            <h4 className={HEADING}>{t("proj.about")}</h4>
            {project.about[lang].map((text) => (
              <p key={text} className="mb-4 max-w-[62ch] text-lg/7">
                {text}
              </p>
            ))}
            <h4 className={cn(HEADING, "mt-8")}>{t("proj.does")}</h4>
            <ul className="max-w-[62ch] list-disc pl-5 text-base/6.5">
              {project.features[lang].map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className={HEADING}>{t("proj.role")}</h4>
            <p className="mb-8 text-base/6.5">{project.role[lang]}</p>
            <h4 className={HEADING}>{t("proj.tech")}</h4>
            <ul className={cn(chips, "mb-8")}>
              {project.tech.map((x) => (
                <li key={x} className={chip}>
                  {translateTech(x, lang)}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              <ProjectLinks project={project} />
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
