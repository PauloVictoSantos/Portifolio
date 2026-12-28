import type { Skill } from "@/content/skills";
import { cn } from "@/lib/utils";

/** Ícone de tecnologia (Devicon, licença MIT, em public/icones); os de uma cor só são invertidos no tema escuro. */
export function SkillIcon({
  skill,
  className,
}: {
  skill: Pick<Skill, "ic" | "mono">;
  /** Tamanho do ícone. */
  className: string;
}) {
  const base = cn("block object-contain", className);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- SVG pequeno, não precisa de otimização
    <img
      className={cn(base, skill.mono && "dark:invert")}
      src={`/icones/${skill.ic}.svg`}
      loading="lazy"
      decoding="async"
      alt=""
    />
  );
}
