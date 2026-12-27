"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { LAYERS, SKILLS, translateChip, type LayerId } from "@/content/skills";
import { useLang } from "@/lib/i18n";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Reveal } from "@/components/interactions/reveal";
import { computeLayout, usePyramid } from "@/components/interactions/use-pyramid";
import { SkillIcon } from "@/components/ui/skill-icon";
import { Sprite } from "@/components/ui/sprite";

export function Skills() {
  const { t, lang } = useLang();
  const reduced = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const meRef = useRef<HTMLDivElement>(null);
  const cubesRef = useRef<Map<string, HTMLButtonElement>>(new Map());

  const [sel, setSel] = useState<string | null>(null);
  const [layer, setLayer] = useState<LayerId | null>(null);

  const layout = useMemo(() => computeLayout(), []);
  const { isCubeLocked } = usePyramid({ wrapRef, stageRef, meRef, cubesRef, reduced });

  const selectSkill = (name: string) => {
    if (isCubeLocked(name)) return;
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
    <section className="sec" id="skills">
      <div className="container skills-grid">
        <Reveal className="skills-copy">
          <span className="eyebrow pf-label">{t("skills.eyebrow")}</span>
          <h2 className="sec-title">{t("skills.title")}</h2>
          <p className="sec-desc">{t("skills.desc")}</p>

          <div className="layer-btns" id="layerBtns" role="group" aria-label={t("skills.layers")}>
            {LAYERS.map((l) => (
              <button
                key={l.id}
                className="pf-btn pf-btn--secondary pf-btn--sm"
                type="button"
                aria-pressed={layer === l.id}
                onClick={() => pickLayer(l.id)}
              >
                {l.name[lang]}
              </button>
            ))}
          </div>

          <div
            className={`pf-skill-detail${detailLayer ? "" : " is-empty"}`}
            id="detail"
            aria-live="polite"
          >
            {!detailLayer ? (
              <p className="pf-skill-detail__hint">{t("skills.hint")}</p>
            ) : !selSkill ? (
              <>
                <div className="pf-skill-detail__layer pf-label">{detailLayer.name[lang]}</div>
                <h3 className="pf-skill-detail__title">{detailLayer.focus[lang]}</h3>
                <ul className="pf-skill-detail__list">
                  {SKILLS.filter((s) => s.layer === detailLayer.id).map((s) => (
                    <li key={s.n}>
                      <button type="button" onClick={() => selectSkill(s.n)}>
                        <span className="pf-skill-detail__ico">
                          <SkillIcon skill={s} />
                        </span>
                        {s.n}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <div className="pf-skill-detail__head">
                  <span className="pf-skill-detail__ico">
                    <SkillIcon skill={selSkill} />
                  </span>
                  <div>
                    <div className="pf-skill-detail__layer pf-label">
                      {detailLayer.name[lang]} · {detailLayer.focus[lang]}
                    </div>
                    <h3 className="pf-skill-detail__title">{selSkill.n}</h3>
                  </div>
                </div>
                <dl className="pf-skill-detail__rows">
                  <div>
                    <dt className="pf-label">{t("skills.what")}</dt>
                    <dd>{selSkill.d[lang]}</dd>
                  </div>
                  <div>
                    <dt className="pf-label">{t("skills.projects")}</dt>
                    <dd className="pf-chips">
                      {selSkill.p.map((x) => (
                        <span key={x} className="pf-chip">
                          {translateChip(x, lang)}
                        </span>
                      ))}
                    </dd>
                  </div>
                  <div>
                    <dt className="pf-label">{t("skills.how")}</dt>
                    <dd>{selSkill.u[lang]}</dd>
                  </div>
                </dl>
              </>
            )}
          </div>

          <div className="skills-actions">
            <button
              className="pf-btn pf-btn--ghost pf-btn--sm"
              id="replay"
              type="button"
              disabled={reduced}
              style={{ marginLeft: "calc(-1 * var(--space-4))" }}
            >
              <span>{t("skills.replay")}</span>
            </button>
          </div>
        </Reveal>

        <div className="stage-wrap" id="stageWrap" ref={wrapRef}>
          <div className="stage" id="stage" ref={stageRef}>
            <span className="plat" style={{ left: 86, width: 150, top: 96 }} aria-hidden="true" />
            <span className="plat" style={{ left: 364, width: 150, top: 96 }} aria-hidden="true" />
            <div className="pf-ground" aria-hidden="true" />
            {layout.map(({ skill, sx, sy }) => (
              <button
                key={skill.n}
                ref={(el) => {
                  if (el) cubesRef.current.set(skill.n, el);
                  else cubesRef.current.delete(skill.n);
                }}
                type="button"
                className={`pf-cube${layer === skill.layer ? " is-layer" : ""}`}
                aria-pressed={sel === skill.n}
                aria-label={skill.n}
                onClick={() => selectSkill(skill.n)}
                style={
                  {
                    width: 80,
                    height: 64,
                    "--s": "64px",
                    transform: `translate(${sx}px, ${sy}px)`,
                  } as CSSProperties
                }
              >
                <SkillIcon skill={skill} />
                <span className="pf-cube__name">{skill.n.replace(" CSS", "")}</span>
              </button>
            ))}
            <div className="me" id="me" ref={meRef} aria-hidden="true">
              <Sprite />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
