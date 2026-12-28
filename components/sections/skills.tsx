"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import {
  LAYERS,
  SKILLS,
  translateChip,
  type LayerId,
} from "@/content/skills";
import { useLang } from "@/lib/i18n";
import { useMascotHidden } from "@/lib/mascot-visibility";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Reveal } from "@/components/interactions/reveal";
import { computeLayout, usePyramid } from "@/components/interactions/use-pyramid";
import { SkillIcon } from "@/components/ui/skill-icon";
import { Sprite } from "@/components/ui/sprite";
import { btn, chip, chips, container, eyebrow, grid12, label, secDesc, secTitle, section } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

/* cubo: frente é o próprio botão; topo e lateral são ::before e ::after inclinados */
const CUBE = cn(
  "pf-cube absolute top-0 left-0 grid origin-top-left cursor-pointer place-items-center content-center gap-[3px] rounded-[3px] px-1 will-change-transform",
  "border-(--edge) bg-(--front) text-ink transition-colors duration-(--dur-fast) ease-standard",
  "[--front:var(--surface-1)] [--side:var(--surface-2)] [--top:var(--surface-3)]",
  "before:pointer-events-none before:absolute before:-inset-x-px before:bottom-full before:h-[8.96px] before:origin-bottom-left before:[transform:skewX(-45deg)] before:border before:border-(--edge) before:bg-(--top) before:transition-colors",
  "after:pointer-events-none after:absolute after:-inset-y-px after:left-full after:w-[8.96px] after:origin-top-left after:[transform:skewY(-45deg)] after:border after:border-(--edge) after:bg-(--side) after:transition-colors",
  "aria-pressed:text-on-accent aria-pressed:[--edge:var(--accent-ink)] aria-pressed:[--front:var(--accent)] aria-pressed:[--side:var(--accent-pressed)] aria-pressed:[--top:var(--accent-hover)]",
  "disabled:cursor-default [&.is-loose]:pointer-events-none [&.is-loose]:z-3",
);
const DETAIL_ICON = "grid flex-none place-items-center rounded-md border border-border bg-surface-2";
const DETAIL_LAYER = cn(label, "mb-1 text-accent-ink");
const DETAIL_TITLE = "text-2xl/[1.2] font-bold tracking-[-.01em]";
const ROW = "grid gap-1 border-b border-border py-3 last:border-b-0 last:pb-0";
const ROW_TERM = cn(label, "pt-[3px] text-ink-subtle");
const ROW_TEXT = "text-[15px]/5.5 text-ink";
const PLATFORM = "plat absolute h-0 border-t-2 border-ink";

export function Skills() {
  const { t, lang } = useLang();
  const reduced = useReducedMotion();
  const noMascot = useMascotHidden();
  const ready = reduced || noMascot;
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const meRef = useRef<HTMLDivElement>(null);
  const cubesRef = useRef<Map<string, HTMLButtonElement>>(new Map());

  const [sel, setSel] = useState<string | null>(null);
  const [layer, setLayer] = useState<LayerId | null>(null);

  const layout = useMemo(() => computeLayout(), []);
  const { isCubeLocked } = usePyramid({ wrapRef, stageRef, meRef, cubesRef, ready });

  const selectSkill = (name: string) => {
    setSel(name);
    setLayer(null);
  };
  const pickLayer = (id: LayerId) => {
    setLayer((prev) => (prev === id ? null : id));
    setSel(null);
  };

  const selSkill = sel ? SKILLS.find((s) => s.n === sel) : undefined;
  const detailLayerId = selSkill ? selSkill.layer : layer;
  const detailLayer = LAYERS.find((l) => l.id === detailLayerId);

  return (
    <section className={section} id="skills">
      <div className={cn(container, grid12, "items-center gap-y-10")}>
        <Reveal className="col-[1/6] max-lg:col-span-full">
          <span className={eyebrow}>{t("skills.eyebrow")}</span>
          <h2 className={cn(secTitle, "mt-4 mb-6")}>{t("skills.title")}</h2>
          <p className={cn(secDesc, "mb-6")}>{t("skills.desc")}</p>

          <div className="mb-4 flex flex-wrap gap-2" id="layerBtns" role="group" aria-label={t("skills.layers")}>
            {LAYERS.map((l) => (
              <button
                key={l.id}
                className={btn(
                  "secondary",
                  "sm",
                  "aria-pressed:border-accent-ink aria-pressed:bg-accent aria-pressed:text-on-accent",
                )}
                type="button"
                aria-pressed={layer === l.id}
                onClick={() => pickLayer(l.id)}
              >
                {l.name[lang]}
              </button>
            ))}
          </div>

          <div
            className="pf-skill-detail rounded-lg border border-border-strong bg-surface-1 p-5"
            id="detail"
            aria-live="polite"
          >
            {!detailLayer ? (
              <p className="text-[15px]/5.5 text-ink-subtle">{t("skills.hint")}</p>
            ) : !selSkill ? (
              <>
                <div className={DETAIL_LAYER}>{detailLayer.name[lang]}</div>
                <h3 className={DETAIL_TITLE}>{detailLayer.focus[lang]}</h3>
                <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
                  {SKILLS.filter((s) => s.layer === detailLayer.id).map((s) => (
                    <li key={s.n}>
                      <button
                        type="button"
                        className="flex w-full cursor-pointer items-center gap-3 rounded-md border border-border p-2 text-left text-sm font-medium text-ink hover:border-accent-ink"
                        onClick={() => selectSkill(s.n)}
                      >
                        <span className={cn(DETAIL_ICON, "size-9")}>
                          <SkillIcon skill={s} className="size-5.5" />
                        </span>
                        {s.n}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <div className="mb-1 flex items-center gap-4 border-b border-border pb-4">
                  <span className={cn(DETAIL_ICON, "size-11")}>
                    <SkillIcon skill={selSkill} className="size-6.5" />
                  </span>
                  <div>
                    <div className={DETAIL_LAYER}>
                      {detailLayer.name[lang]} · {detailLayer.focus[lang]}
                    </div>
                    <h3 className={DETAIL_TITLE}>{selSkill.n}</h3>
                  </div>
                </div>
                <dl>
                  <div className={ROW}>
                    <dt className={ROW_TERM}>{t("skills.what")}</dt>
                    <dd className={ROW_TEXT}>{selSkill.d[lang]}</dd>
                  </div>
                  <div className={ROW}>
                    <dt className={ROW_TERM}>{t("skills.projects")}</dt>
                    <dd className={cn(chips, ROW_TEXT)}>
                      {selSkill.p.map((x) => (
                        <span key={x} className={chip}>
                          {translateChip(x, lang)}
                        </span>
                      ))}
                    </dd>
                  </div>
                  <div className={ROW}>
                    <dt className={ROW_TERM}>{t("skills.how")}</dt>
                    <dd className={ROW_TEXT}>{selSkill.u[lang]}</dd>
                  </div>
                </dl>
              </>
            )}
          </div>

          <div className="mt-4 flex items-center gap-4">
            <button
              className={btn("ghost", "sm", "-ml-4")}
              id="replay"
              type="button"
              disabled={ready}
            >
              <span>{t("skills.replay")}</span>
            </button>
          </div>
        </Reveal>

        <div className="relative col-[6/13] w-full max-lg:col-span-full" id="stageWrap" ref={wrapRef}>
          <div className="absolute top-0 left-0 h-[560px] w-[600px] origin-top-left" id="stage" ref={stageRef}>
            <span data-mascot-surface="plataforma" className={PLATFORM} style={{ left: 86, width: 150, top: 96 }} aria-hidden="true" />
            <span data-mascot-surface="plataforma" className={PLATFORM} style={{ left: 364, width: 150, top: 96 }} aria-hidden="true" />
            <div className="absolute inset-x-0 top-[540px] h-0 border-t-2 border-ink" aria-hidden="true" />
            {layout.map(({ skill, sx, sy }) => (
              <button
                key={skill.n}
                ref={(el) => {
                  if (el) cubesRef.current.set(skill.n, el);
                  else cubesRef.current.delete(skill.n);
                }}
                type="button"
                className={cn(
                  CUBE,
                  layer === skill.layer
                    ? "border-2 [--edge:var(--accent-ink)]"
                    : "border [--edge:var(--border-strong)] hover:[--edge:var(--ink-muted)]",
                )}
                aria-pressed={sel === skill.n}
                aria-label={skill.n}
                onClick={() => {
                  if (!isCubeLocked(skill.n)) selectSkill(skill.n);
                }}
                style={
                  {
                    width: 80,
                    height: 64,
                    transform: `translate(${sx}px, ${sy}px)`,
                  } as CSSProperties
                }
              >
                <SkillIcon skill={skill} className="size-[24.32px]" />
                <span className={cn(
                    "max-w-[90%] truncate text-[8px]/none font-bold tracking-[.04em] uppercase",
                    sel === skill.n ? "text-on-accent" : "text-ink-muted",
                  )}>{skill.n.replace(" CSS", "")}</span>
              </button>
            ))}
            <div className="me pointer-events-none invisible absolute top-0 left-0 z-4 will-change-transform [&.is-on]:visible" id="me" ref={meRef} aria-hidden="true">
              <Sprite />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
