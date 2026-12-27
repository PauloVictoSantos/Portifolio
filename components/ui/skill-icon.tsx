import { SKILL_ICONS } from "@/content/skill-icons";
import type { Skill } from "@/content/skills";
import { cn } from "@/lib/utils";

/** Ícone de tecnologia; o da AWS tem variantes claro/escuro trocadas via CSS. */
export function SkillIcon({
  skill,
  className,
}: {
  skill: Pick<Skill, "ic" | "mono">;
  /** Tamanho do ícone. */
  className: string;
}) {
  const base = cn("block object-contain", className);
  if (skill.ic === "aws") {
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element -- data URI minúsculo embutido */}
        <img className={cn(base, "dark:hidden")} src={SKILL_ICONS.aws} alt="" />
        {/* eslint-disable-next-line @next/next/no-img-element -- data URI minúsculo embutido */}
        <img className={cn(base, "hidden dark:block")} src={SKILL_ICONS.aws_d} alt="" />
      </>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- data URI minúsculo embutido
    <img
      className={cn(base, skill.mono && "dark:invert")}
      src={SKILL_ICONS[skill.ic]}
      alt=""
    />
  );
}
