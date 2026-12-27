import type { Lang } from "@/lib/i18n";

export interface Project {
  name: string;
  tag: Record<Lang, string>;
  img?: string;
  demo?: string;
  repo?: string;
  /** [sigla, nome completo] exibidos como chips. */
  skills: [string, string][];
  desc: Record<Lang, string>;
}

export const PROJECTS: Project[] = [
  {
    name: "EcoRoots",
    tag: { pt: "IoT + IA", en: "IoT + AI" },
    repo: "#",
    skills: [
      ["TS", "TypeScript"],
      ["Re", "React"],
      ["Nd", "Node.js"],
      ["Py", "Python"],
      ["IoT", "IoT"],
      ["IA", "IA / ML"],
    ],
    desc: {
      pt: "Monitoramento de cultivo com sensores IoT e IA. Projeto apresentado no Inovatech.",
      en: "Crop monitoring with IoT sensors and AI. Presented at Inovatech.",
    },
  },
  {
    name: "A.U.R.A",
    tag: { pt: "Robótica · Acessibilidade", en: "Robotics · Accessibility" },
    repo: "#",
    skills: [
      ["Py", "Python"],
      ["C++", "C++"],
      ["IoT", "Hardware"],
      ["Gt", "Git"],
    ],
    desc: {
      pt: "Braço robótico de acessibilidade. Liderei a equipe de desenvolvimento do software.",
      en: "An accessibility robotic arm. I led the software development team.",
    },
  },
  {
    name: "Dopanima",
    tag: { pt: "Full-stack · CMS", en: "Full-stack · CMS" },
    demo: "#",
    repo: "#",
    skills: [
      ["Nx", "Next.js"],
      ["TS", "TypeScript"],
      ["Nd", "Node.js"],
      ["Pg", "PostgreSQL"],
      ["Jt", "Jest"],
      ["Dk", "Docker"],
    ],
    desc: {
      pt: "Blog com CMS próprio: painel de publicação, API e banco de dados — do schema ao deploy.",
      en: "A blog with its own CMS: publishing dashboard, API and database — from schema to deploy.",
    },
  },
  {
    name: "Pluton",
    tag: { pt: "Projeto", en: "Project" },
    skills: [
      ["TS", "TypeScript"],
      ["Re", "React"],
    ],
    desc: {
      pt: "[Placeholder] Descreva o Pluton: o problema, o seu papel e o resultado.",
      en: "[Placeholder] Describe Pluton: the problem, your role and the outcome.",
    },
  },
];
