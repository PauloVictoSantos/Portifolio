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
  { m: "Ht", n: "HTML", ic: "html5", layer: "base", p: ["Dopanima", "EcoRoots", "Portfólio"], u: { pt: "Estrutura semântica das páginas e formulários acessíveis.", en: "Semantic page structure and accessible forms." }, d: { pt: "Linguagem de marcação que estrutura o conteúdo de toda página web: títulos, textos, links, imagens e formulários.", en: "Markup language that structures the content of every web page: headings, text, links, images and forms." } },
  { m: "Cs", n: "CSS", ic: "css3", layer: "base", p: ["Dopanima", "Portfólio"], u: { pt: "Layouts responsivos, temas claro/escuro e animações.", en: "Responsive layouts, light/dark themes and animation." }, d: { pt: "Linguagem de estilos que define layout, cores, tipografia, responsividade e animações.", en: "Style language that defines layout, colors, typography, responsiveness and animation." } },
  { m: "JS", n: "JavaScript", ic: "js", layer: "base", p: ["Dopanima", "EcoRoots", "EMBRAPII"], u: { pt: "Lógica das interfaces e integração com APIs.", en: "Interface logic and API integration." }, d: { pt: "A linguagem de programação da web: dá comportamento às páginas no navegador e também roda no servidor.", en: "The programming language of the web: adds behavior to pages in the browser and also runs on the server." } },
  { m: "Re", n: "React", ic: "react", layer: "lower", p: ["EMBRAPII", "EcoRoots"], u: { pt: "Componentes e telas do sistema desenvolvido pela equipe na EMBRAPII.", en: "Components and screens for the system my team built at EMBRAPII." }, d: { pt: "Biblioteca JavaScript para construir interfaces com componentes reutilizáveis e estado.", en: "JavaScript library for building interfaces from reusable, stateful components." } },
  { m: "Vu", n: "Vue", ic: "vue", layer: "lower", p: ["Projetos pessoais"], u: { pt: "Estudos de interfaces reativas e componentes.", en: "Studying reactive interfaces and components." }, d: { pt: "Framework JavaScript progressivo para interfaces reativas, simples de adotar aos poucos.", en: "Progressive JavaScript framework for reactive interfaces, easy to adopt step by step." } },
  { m: "Nx", n: "Next.js", ic: "next", mono: true, layer: "lower", p: ["Dopanima"], u: { pt: "Blog e painel do CMS com renderização no servidor.", en: "The blog and CMS dashboard with server rendering." }, d: { pt: "Framework React com renderização no servidor, rotas por arquivo e otimizações de produção.", en: "React framework with server rendering, file-based routing and production optimizations." } },
  { m: "Tw", n: "Tailwind CSS", ic: "tailwind", layer: "lower", p: ["Dopanima"], u: { pt: "Estilização das telas do blog e do painel.", en: "Styling the blog and dashboard screens." }, d: { pt: "Framework CSS utilitário: estiliza direto no HTML com classes pequenas e consistentes.", en: "Utility-first CSS framework: style directly in the markup with small, consistent classes." } },
  { m: "Nd", n: "Node.js", ic: "node", layer: "upper", p: ["EMBRAPII", "Dopanima"], u: { pt: "APIs REST e regras de negócio no servidor.", en: "REST APIs and server-side business logic." }, d: { pt: "Ambiente que executa JavaScript no servidor, ideal para APIs, serviços e ferramentas.", en: "Runtime that executes JavaScript on the server, great for APIs, services and tooling." } },
  { m: "Ex", n: "Express", ic: "express", mono: true, layer: "upper", p: ["Dopanima"], u: { pt: "Rotas, middlewares e autenticação da API.", en: "API routes, middleware and authentication." }, d: { pt: "Framework minimalista para criar servidores HTTP e APIs REST em Node.js.", en: "Minimal framework for building HTTP servers and REST APIs in Node.js." } },
  { m: "Ns", n: "NestJS", ic: "nest", layer: "upper", p: ["Projetos pessoais"], u: { pt: "APIs modulares em TypeScript, com módulos e injeção de dependência.", en: "Modular TypeScript APIs with modules and dependency injection." }, d: { pt: "Framework Node.js com TypeScript e arquitetura modular para APIs grandes e testáveis.", en: "Node.js framework with TypeScript and a modular architecture for large, testable APIs." } },
  { m: "Pg", n: "PostgreSQL", ic: "pg", layer: "upper", p: ["Dopanima"], u: { pt: "Modelagem das tabelas de posts, usuários e categorias.", en: "Modeling the posts, users and categories tables." }, d: { pt: "Banco de dados relacional open source, robusto, com SQL completo e transações.", en: "Robust open-source relational database with full SQL and transactions." } },
  { m: "Mg", n: "MongoDB", ic: "mongo", layer: "upper", p: ["EcoRoots"], u: { pt: "Armazenamento das leituras dos sensores.", en: "Storing sensor readings." }, d: { pt: "Banco de dados NoSQL que guarda documentos no formato JSON, com esquema flexível.", en: "NoSQL database that stores JSON-like documents with a flexible schema." } },
  { m: "Gt", n: "Git", ic: "git", layer: "top", p: ["EMBRAPII", "Todos os projetos"], u: { pt: "Versionamento e fluxo de pull requests em equipe.", en: "Version control and team pull-request flow." }, d: { pt: "Controle de versão distribuído para registrar mudanças e colaborar no código.", en: "Distributed version control for tracking changes and collaborating on code." } },
  { m: "Dk", n: "Docker", ic: "docker", layer: "top", p: ["Dopanima"], u: { pt: "Ambiente local com API e banco em contêineres.", en: "Local environment with API and database in containers." }, d: { pt: "Empacota aplicações em contêineres que rodam igual em qualquer máquina ou servidor.", en: "Packages apps into containers that run the same on any machine or server." } },
  { m: "Jt", n: "Jest", ic: "jest", layer: "top", thrown: true, p: ["Dopanima"], u: { pt: "Testes unitários das regras da API.", en: "Unit tests for API business rules." }, d: { pt: "Framework de testes para JavaScript e TypeScript: testes unitários, mocks e cobertura.", en: "Testing framework for JavaScript and TypeScript: unit tests, mocks and coverage." } },
  { m: "AWS", n: "AWS", ic: "aws", layer: "top", thrown: true, p: ["Projetos pessoais"], u: { pt: "Hospedagem e armazenamento de arquivos.", en: "Hosting and file storage." }, d: { pt: "Plataforma de nuvem da Amazon: servidores, bancos, armazenamento e filas sob demanda.", en: "Amazon’s cloud platform: on-demand servers, databases, storage and queues." } },
  { m: "Vc", n: "Vercel", ic: "vercel", mono: true, layer: "top", thrown: true, p: ["Dopanima", "Portfólio"], u: { pt: "Deploy do front-end com preview a cada push.", en: "Front-end deploys with a preview on every push." }, d: { pt: "Plataforma de deploy para front-ends e Next.js, com preview automático a cada push.", en: "Deployment platform for front-ends and Next.js, with automatic previews on every push." } },
];

/** Tradução dos chips de projeto da seção Skills. */
export function translateChip(label: string, lang: Lang): string {
  if (lang !== "en") return label;
  const map: Record<string, string> = {
    "Projetos pessoais": "Personal projects",
    "Todos os projetos": "Every project",
    "Portfólio": "Portfolio",
  };
  return map[label] ?? label;
}
