import { Reveal } from "@/components/interactions/reveal";

interface SectionHeadProps {
  eyebrow: string;
  title: string;
  desc?: string;
}

export function SectionHead({ eyebrow, title, desc }: SectionHeadProps) {
  return (
    <Reveal className="sec-head">
      <span className="eyebrow pf-label">{eyebrow}</span>
      <h2 className="sec-title">{title}</h2>
      {desc ? <p className="sec-desc">{desc}</p> : null}
    </Reveal>
  );
}
