import type { Lang } from "@/lib/i18n";

export type LayerId = "top" | "upper" | "lower" | "base";

export interface SkillLayer {
  id: LayerId;
  name: Record<Lang, string>;
  focus: Record<Lang, string>;
}

export interface Skill {
  m: string;
  n: string;
  ic: string;
  mono?: boolean;
  layer: LayerId;
  /** true = o boneco pega na pilha e joga no topo, um por um. */
  thrown?: boolean;
  p: string[];
  u: Record<Lang, string>;
  d: Record<Lang, string>;
}

/** Camadas da pirâmide (do topo para a base na UI). */
export const LAYERS: SkillLayer[] = [
  { id: "top", name: { pt: "Topo", en: "Top" }, focus: { pt: "Publicação e Manutenção", en: "Shipping & Maintenance" } },
  { id: "upper", name: { pt: "Meio-Superior", en: "Upper-middle" }, focus: { pt: "Servidor e Banco de Dados", en: "Server & Database" } },
  { id: "lower", name: { pt: "Meio-Inferior", en: "Lower-middle" }, focus: { pt: "Interfaces Modernas", en: "Modern Interfaces" } },
  { id: "base", name: { pt: "Base", en: "Base" }, focus: { pt: "Estrutura e Lógica", en: "Structure & Logic" } },
];

export const SKILLS: Skill[] = [
  { m: "Ht", n: "HTML", ic: "html5", layer: "base", p: ["Pluto","EcoRoots","EstudaAI","Dopanima","Portfólio"], u: { pt: "Estrutura das páginas e dos formulários.", en: "Structure of pages and forms." }, d: { pt: "Linguagem de marcação que estrutura o conteúdo de toda página web: títulos, textos, links, imagens e formulários.", en: "Markup language that structures the content of every web page: headings, text, links, images and forms." } },
  { m: "Cs", n: "CSS", ic: "css3", layer: "base", p: ["Pluto","EcoRoots","EstudaAI","Dopanima","Portfólio"], u: { pt: "Layouts responsivos, temas claro e escuro e animações.", en: "Responsive layouts, light and dark themes and animation." }, d: { pt: "Linguagem de estilos que define layout, cores, tipografia, responsividade e animações.", en: "Style language that defines layout, colors, typography, responsiveness and animation." } },
  { m: "JS", n: "JavaScript", ic: "js", layer: "base", p: ["Todos os projetos"], u: { pt: "Base de todas as interfaces e APIs, quase sempre com TypeScript.", en: "The base of every interface and API, almost always with TypeScript." }, d: { pt: "A linguagem de programação da web: dá comportamento às páginas no navegador e também roda no servidor.", en: "The programming language of the web: adds behavior to pages in the browser and also runs on the server." } },
  { m: "TS", n: "TypeScript", ic: "typescript", layer: "base", p: ["Pluto","EcoRoots","EstudaAI","Dopanima","EMBRAPII"], u: { pt: "Tipos no site e na API, para pegar erros antes de rodar.", en: "Types across website and API, to catch errors before running." }, d: { pt: "JavaScript com tipos: o editor e o build apontam erros antes de o código rodar.", en: "JavaScript with types: the editor and the build flag errors before the code runs." } },
  { m: "Re", n: "React", ic: "react", layer: "lower", p: ["Pluto","EcoRoots","EstudaAI","Dopanima","EMBRAPII"], u: { pt: "Componentes e telas de todos os aplicativos.", en: "Components and screens for all the apps." }, d: { pt: "Biblioteca JavaScript para construir interfaces com componentes reutilizáveis e estado.", en: "JavaScript library for building interfaces from reusable, stateful components." } },
  { m: "Nx", n: "Next.js", ic: "next", mono: true, layer: "lower", p: ["Pluto","EcoRoots","EstudaAI","Dopanima","A.U.R.A","Portfólio"], u: { pt: "Sites e painéis, com páginas montadas no servidor.", en: "Websites and dashboards, with pages rendered on the server." }, d: { pt: "Framework React com renderização no servidor, rotas por arquivo e otimizações de produção.", en: "React framework with server rendering, file-based routing and production optimizations." } },
  { m: "Tw", n: "Tailwind CSS", ic: "tailwind", layer: "lower", p: ["Pluto","EcoRoots","EstudaAI","Dopanima"], u: { pt: "Estilo das telas dos aplicativos.", en: "Styling the app screens." }, d: { pt: "Framework CSS utilitário: estiliza direto no HTML com classes pequenas e consistentes.", en: "Utility-first CSS framework: style directly in the markup with small, consistent classes." } },
  { m: "Nd", n: "Node.js", ic: "node", layer: "upper", p: ["Pluto","Dopanima","EMBRAPII"], u: { pt: "APIs e regras de negócio no servidor.", en: "APIs and business rules on the server." }, d: { pt: "Ambiente que executa JavaScript no servidor, ideal para APIs, serviços e ferramentas.", en: "Runtime that executes JavaScript on the server, great for APIs, services and tooling." } },
  { m: "Fs", n: "Fastify", ic: "fastify", mono: true, layer: "upper", p: ["Pluto"], u: { pt: "API do Pluto, com entradas e saídas validadas pelo Zod.", en: "The Pluto API, with inputs and outputs validated by Zod." }, d: { pt: "Framework para criar APIs em Node.js, com foco em velocidade e validação.", en: "Framework for building Node.js APIs, focused on speed and validation." } },
  { m: "Ex", n: "Express", ic: "express", mono: true, layer: "upper", p: ["Dopanima"], u: { pt: "API do blog e do painel, com permissões por função.", en: "The blog and dashboard API, with role-based permissions." }, d: { pt: "Framework minimalista para criar servidores HTTP e APIs REST em Node.js.", en: "Minimal framework for building HTTP servers and REST APIs in Node.js." } },
  { m: "Pg", n: "PostgreSQL", ic: "pg", layer: "upper", p: ["EcoRoots"], u: { pt: "Plantas, leituras e relatórios, pelo Supabase.", en: "Plants, readings and reports, through Supabase." }, d: { pt: "Banco de dados relacional open source, robusto, com SQL completo e transações.", en: "Robust open-source relational database with full SQL and transactions." } },
  { m: "Mg", n: "MongoDB", ic: "mongo", layer: "upper", p: ["Pluto","EstudaAI"], u: { pt: "Transações e planos no Pluto; lições e questões no EstudaAI.", en: "Transactions and plans in Pluto; lessons and questions in EstudaAI." }, d: { pt: "Banco de dados NoSQL que guarda documentos no formato JSON, com esquema flexível.", en: "NoSQL database that stores JSON-like documents with a flexible schema." } },
  { m: "My", n: "MySQL", ic: "mysql", layer: "upper", p: ["Dopanima"], u: { pt: "Posts, usuários, comentários e mídia, com Prisma.", en: "Posts, users, comments and media, with Prisma." }, d: { pt: "Banco de dados relacional open source, muito usado em aplicações web.", en: "Open-source relational database, widely used in web applications." } },
  { m: "Gt", n: "Git", ic: "git", layer: "top", p: ["Todos os projetos"], u: { pt: "Histórico de versões de todos os projetos.", en: "Version history for every project." }, d: { pt: "Controle de versão distribuído para registrar mudanças e colaborar no código.", en: "Distributed version control for tracking changes and collaborating on code." } },
  { m: "Vt", n: "Vitest", ic: "vitest", thrown: true, layer: "top", p: ["Pluto","EstudaAI"], u: { pt: "Testes do motor financeiro, da API e do cálculo de nota.", en: "Tests for the finance engine, the API and the score calculation." }, d: { pt: "Ferramenta de testes automatizados para JavaScript e TypeScript.", en: "Automated testing tool for JavaScript and TypeScript." } },
  { m: "GA", n: "GitHub Actions", ic: "githubactions", thrown: true, layer: "top", p: ["Pluto"], u: { pt: "Testes a cada push e backup diário.", en: "Tests on every push and a daily backup." }, d: { pt: "Automação do GitHub: roda testes, builds e tarefas agendadas.", en: "GitHub automation: runs tests, builds and scheduled jobs." } },
  { m: "Vc", n: "Vercel", ic: "vercel", mono: true, thrown: true, layer: "top", p: ["EcoRoots","EstudaAI","A.U.R.A","Portfólio"], u: { pt: "Publicação dos sites.", en: "Publishing the websites." }, d: { pt: "Plataforma de deploy para front-ends e Next.js, com preview automático a cada push.", en: "Deployment platform for front-ends and Next.js, with automatic previews on every push." } },
];

/** Tradução dos chips de projeto da seção Skills. */
export function translateChip(label: string, lang: Lang): string {
  if (lang !== "en") return label;
  const map: Record<string, string> = {
    "Todos os projetos": "Every project",
    "Portfólio": "Portfolio",
  };
  return map[label] ?? label;
}

export function translateTech(tech: string, lang: Lang): string {
  if (lang !== "en") return tech;
  const map: Record<string, string> = {
    "Comunicação serial": "Serial communication",
    "Reconhecimento de voz": "Speech recognition",
  };
  return map[tech] ?? tech;
}
