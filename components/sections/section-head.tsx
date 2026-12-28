import { Reveal } from "@/components/interactions/reveal";
import { eyebrow as eyebrowClass, secDesc, secHead, secTitle } from "@/components/ui/styles";

interface SectionHeadProps {
  eyebrow: string;
  title: string;
  desc?: string;
}

export function SectionHead({ eyebrow, title, desc }: SectionHeadProps) {
  return (
    <Reveal className={secHead}>
      <span className={eyebrowClass}>{eyebrow}</span>
      <h2 className={secTitle}>{title}</h2>
      {desc ? <p className={secDesc}>{desc}</p> : null}
    </Reveal>
  );
}
