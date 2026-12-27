import { SKILL_ICONS } from "@/content/skill-icons";
import type { Skill } from "@/content/skills";

/** Ícone de tecnologia; o da AWS tem variantes claro/escuro trocadas via CSS. */
export function SkillIcon({ skill }: { skill: Pick<Skill, "ic" | "mono"> }) {
  if (skill.ic === "aws") {
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element -- data URI minúsculo embutido */}
        <img className="pf-cube__ico pf-ico-l" src={SKILL_ICONS.aws} alt="" />
        {/* eslint-disable-next-line @next/next/no-img-element -- data URI minúsculo embutido */}
        <img className="pf-cube__ico pf-ico-d" src={SKILL_ICONS.aws_d} alt="" />
      </>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- data URI minúsculo embutido
    <img
      className={`pf-cube__ico${skill.mono ? " pf-ico-mono" : ""}`}
      src={SKILL_ICONS[skill.ic]}
      alt=""
    />
  );
}
