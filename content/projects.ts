import type { Lang } from "@/lib/i18n";

type Text = Record<Lang, string>;

export interface ProjectImage {
  src: string;
  /** Versão para o tema escuro, quando existe. */
  dark?: string;
  w: number;
  h: number;
  alt: Text;
}

export interface ProjectLink {
  label: Text;
  href: string;
  kind: "demo" | "code";
}

export interface Project {
  id: string;
  name: string;
  tag: Text;
  status?: Text;
  summary: Text;
  /** Descrição completa, em parágrafos, mostrada junto com as telas. */
  about: Record<Lang, string[]>;
  role: Text;
  features: Record<Lang, string[]>;
  tech: string[];
  cover: ProjectImage;
  gallery: ProjectImage[];
  links: ProjectLink[];
}

const CODE: Text = { pt: "Código", en: "Code" };
const DEMO: Text = { pt: "Ver demo", en: "Live demo" };
const GH = "https://github.com/PauloVictoSantos";

const img = (src: string, w: number, h: number, pt: string, en: string, dark?: string): ProjectImage => ({
  src: `/projetos/${src}.webp`,
  dark: dark ? `/projetos/${dark}.webp` : undefined,
  w,
  h,
  alt: { pt, en },
});

export const PROJECTS: Project[] = [
  {
    id: "pluto",
    name: "Pluto",
    tag: { pt: "Finanças pessoais", en: "Personal finance" },
    summary: {
      pt: "App web de finanças pessoais que importa dados do banco, organiza os gastos e monta o plano do mês.",
      en: "A personal finance web app that imports bank data, organizes spending and builds a monthly plan.",
    },
    about: {
      pt: [
        "O Pluto nasceu das planilhas que eu esquecia de preencher. Ele importa contas, cartões, faturas e investimentos direto do banco e reúne tudo em um só lugar, do celular ao computador.",
        "Os cálculos ficam em um motor financeiro próprio, com testes. A IA só conversa e explica: o agente Plutão responde sobre os seus números, simula compras e cria metas, e não grava nada sem a sua confirmação.",
      ],
      en: [
        "Pluto was born from the spreadsheets I kept forgetting to fill in. It imports accounts, cards, bills and investments straight from the bank and brings everything together in one place, from phone to computer.",
        "The calculations live in a finance engine of their own, with tests. The AI only talks and explains: the Plutão agent answers questions about your numbers, simulates purchases and creates goals, and saves nothing without your confirmation.",
      ],
    },
    role: {
      pt: "Projeto pessoal: desenvolvi o site, a API, o motor financeiro e o agente.",
      en: "Personal project: I built the website, the API, the finance engine and the agent.",
    },
    features: {
      pt: [
        "Importa contas, cartões, faturas e investimentos pelo Open Finance.",
        "Detecta gastos fixos no extrato.",
        "Todo dia 1º, monta o plano do mês e explica o porquê de cada decisão.",
        "Tem um agente que simula compras (“Posso comprar?”) e cria metas, sempre com confirmação.",
        "Gera boletos pelo Stripe e lê o cupom fiscal (NFC-e) direto na SEFAZ.",
        "Segurança: Argon2id, 2FA obrigatório, passkeys, dados sensíveis cifrados com AES-256-GCM, exportação e exclusão dos dados e backup diário cifrado.",
      ],
      en: [
        "Imports accounts, cards, bills and investments through Open Finance.",
        "Detects recurring expenses in the bank statement.",
        "On the 1st of each month, builds the monthly plan and explains the reason for each decision.",
        "Has an agent that simulates purchases (“Can I buy it?”) and creates goals, always asking for confirmation.",
        "Issues boletos (Brazilian payment slips) through Stripe and reads store receipts (NFC-e) from the state tax office.",
        "Security: Argon2id, mandatory 2FA, passkeys, sensitive data encrypted with AES-256-GCM, data export and deletion, and a daily encrypted backup.",
      ],
    },
    tech: ["TypeScript", "Next.js", "React", "Tailwind CSS", "Node.js", "Fastify", "Zod", "MongoDB", "Gemini", "Vitest", "GitHub Actions"],
    cover: img("pluto/visao-geral", 2160, 1350, "Visão geral do Pluto: saldo, receitas, despesas e compras recentes, com dados fictícios", "Pluto overview: balance, income, expenses and recent purchases, with fictional data", "pluto/visao-geral-escuro"),
    gallery: [
      img("pluto/plutao", 2160, 1350, "Conversa com o agente, que pergunta o prazo de uma meta e pede confirmação", "Chat with the agent, which asks for a goal deadline and requests confirmation"),
      img("pluto/planejamento", 2160, 1350, "Planejamento do mês com destino para a sobra", "Monthly plan with a destination for the surplus"),
      img("pluto/investimentos", 2160, 1350, "Investimentos com rendimento projetado e meta ligada", "Investments with projected returns and a linked goal"),
      img("pluto/transacoes", 2160, 1350, "Transações com itens a revisar e filtro por forma de pagamento", "Transactions with items to review and a payment method filter"),
      img("pluto/boleto", 2160, 1350, "Tela para gerar boleto com contatos salvos", "Screen to issue a boleto with saved contacts"),
      img("pluto/mobile-visao-geral", 780, 1688, "Visão geral do Pluto no celular", "Pluto overview on a phone"),
      img("pluto/mobile-fixos", 780, 1688, "Gastos fixos no celular", "Recurring expenses on a phone"),
      img("pluto/mobile-lista", 780, 1688, "Lista de compras com leitor de cupom no celular", "Shopping list with receipt scanner on a phone"),
    ],
    links: [
      { kind: "code", label: CODE, href: `${GH}/Pluto` },
      { kind: "demo", label: { pt: "Abrir app (acesso restrito)", en: "Open app (restricted access)" }, href: "https://pluto-sfou.onrender.com/" },
    ],
  },
  {
    id: "ecoroots",
    name: "EcoRoots",
    tag: { pt: "Hidroponia + IA", en: "Hydroponics + AI" },
    summary: {
      pt: "Painel que monitora estufas hidropônicas e usa IA para analisar as plantas. Feito para o Inovatech.",
      en: "A dashboard that monitors hydroponic greenhouses and uses AI to analyze the plants. Built for Inovatech.",
    },
    about: {
      pt: [
        "Na hidroponia, a temperatura da água e a luz precisam ficar na faixa certa. O painel reúne as leituras da estufa em cartões e gráficos, com a faixa ideal ao lado do valor, para que um desvio seja percebido cedo.",
        "Cada planta tem uma ficha com foto, nota de saúde, análise feita pelo Gemini e histórico. Assim, dá para acompanhar a evolução de uma planta sem depender só da observação no dia a dia.",
      ],
      en: [
        "In hydroponics, water temperature and light must stay within the right range. The dashboard gathers the greenhouse readings in cards and charts, with the ideal range next to the value, so a deviation is noticed early.",
        "Each plant has a record with a photo, a health score, an analysis by Gemini and its history. This makes it possible to follow a plant over time without relying only on daily observation.",
      ],
    },
    role: {
      pt: "Liderei o projeto e desenvolvi o painel e a página de apresentação.",
      en: "I led the project and built the dashboard and the presentation page.",
    },
    features: {
      pt: [
        "Mostra temperatura, luminosidade, mapa de plantas, atuadores e relatórios.",
        "Analisa imagens das plantas com o Gemini.",
        "Tem atualização automática das leituras.",
      ],
      en: [
        "Shows temperature, light, plant map, actuators and reports.",
        "Analyzes plant images with Gemini.",
        "Refreshes the readings automatically.",
      ],
    },
    tech: ["TypeScript", "Next.js", "React", "Tailwind CSS", "PostgreSQL", "Supabase", "Gemini"],
    cover: img("ecoroots/painel", 1280, 722, "Painel do EcoRoots com temperatura, luminosidade e gráficos da estufa", "EcoRoots dashboard with temperature, light and greenhouse charts"),
    gallery: [
      img("ecoroots/planta", 800, 825, "Ficha de uma alface com nota de saúde e análise da IA", "Lettuce record with a health score and AI analysis"),
      img("ecoroots/historico", 800, 717, "Histórico de análises de uma planta", "Analysis history of a plant"),
    ],
    links: [
      { kind: "demo", label: DEMO, href: "https://eco-roots-dashboard.vercel.app/" },
      { kind: "code", label: { pt: "Código do painel", en: "Dashboard code" }, href: `${GH}/EcoRootsDashboard` },
      { kind: "code", label: { pt: "Código da página", en: "Landing page code" }, href: `${GH}/PageEcoRoots` },
    ],
  },
  {
    id: "estudaai",
    name: "EstudaAI",
    tag: { pt: "Educação", en: "Education" },
    status: { pt: "Em desenvolvimento", en: "In development" },
    summary: {
      pt: "App de estudos com lições curtas, revisão no momento certo e questões reais do ENEM.",
      en: "A study app with short lessons, well-timed review and real questions from ENEM, Brazil’s national exam.",
    },
    about: {
      pt: [
        "O EstudaAI junta duas partes em um só app: uma trilha com Matemática, Português, Programação e Inglês, e um modo ENEM com questões reais das provas.",
        "O app lê os PDFs das provas e transforma cada página em questões, com texto e imagens. A nota usa o mesmo tipo de modelo do ENEM, e as revisões voltam no momento certo para o conteúdo não ser esquecido.",
      ],
      en: [
        "EstudaAI brings two parts together in one app: a study path with Math, Portuguese, Programming and English, and an ENEM mode with real exam questions.",
        "The app reads the exam PDFs and turns each page into questions, with text and images. The score uses the same type of model as ENEM, and reviews come back at the right time so the content is not forgotten.",
      ],
    },
    role: {
      pt: "Projeto pessoal: desenvolvi o app e a leitura dos PDFs das provas.",
      en: "Personal project: I built the app and the exam PDF reader.",
    },
    features: {
      pt: [
        "Trilha de estudos com lições, níveis e conquistas.",
        "Transforma os PDFs das provas do ENEM em questões.",
        "Calcula a nota com o mesmo tipo de modelo usado no ENEM (TRI).",
        "Programa revisões com repetição espaçada.",
        "Corrige redação com um corretor local e com IA.",
        "Funciona sem internet.",
      ],
      en: [
        "Study path with lessons, levels and achievements.",
        "Turns ENEM exam PDFs into questions.",
        "Calculates the score with the same type of model used by ENEM (item response theory).",
        "Schedules reviews with spaced repetition.",
        "Grades essays with a local checker and with AI.",
        "Works offline.",
      ],
    },
    tech: ["TypeScript", "Next.js", "React", "Tailwind CSS", "MongoDB", "Zod", "Gemini", "Vitest"],
    cover: img("estudaai/hoje", 1348, 648, "Tela Hoje do EstudaAI com a meta e os desafios do dia", "EstudaAI Today screen with the daily goal and challenges"),
    gallery: [
      img("estudaai/trilhas", 1365, 679, "Escolha da matéria na trilha de estudos", "Choosing a subject in the study path"),
      img("estudaai/perfil", 1348, 676, "Perfil com nível, XP e conquistas", "Profile with level, XP and achievements"),
    ],
    links: [
      { kind: "demo", label: DEMO, href: "https://estudaai-phi.vercel.app" },
      { kind: "code", label: CODE, href: `${GH}/EstudaAi` },
    ],
  },
  {
    id: "dopanima",
    name: "Dopanima",
    tag: { pt: "Blog + CMS", en: "Blog + CMS" },
    summary: {
      pt: "Blog de filmes, séries e livros, com painel próprio para escrever, revisar e publicar.",
      en: "A blog about movies, series and books, with its own dashboard to write, review and publish.",
    },
    about: {
      pt: [
        "O Dopanima reúne resenhas de filmes, séries e livros. Cada post pode trazer a ficha técnica, o trailer e onde assistir no Brasil, com dados do TMDB, ou a ficha do livro, com dados do Google Books.",
        "No painel, a equipe escreve, agenda, modera comentários e acompanha os acessos. Enquanto o texto é escrito, uma nota de 0 a 100 mostra o que melhorar para o post ser encontrado no Google.",
      ],
      en: [
        "Dopanima brings together reviews of movies, series and books. Each post can show credits, a trailer and where to watch in Brazil, with data from TMDB, or the book details, with data from Google Books.",
        "In the dashboard, the team writes, schedules, moderates comments and follows the traffic. While the text is being written, a score from 0 to 100 shows what to improve so the post can be found on Google.",
      ],
    },
    role: {
      pt: "Projeto pessoal: desenvolvi o site, o painel, a API e o banco de dados.",
      en: "Personal project: I built the website, the dashboard, the API and the database.",
    },
    features: {
      pt: [
        "Editor com rascunho, agendamento e análise de SEO ao vivo.",
        "Seis níveis de permissão, de leitor a super admin.",
        "Busca dados de filmes no TMDB e de livros no Google Books.",
        "Assistente de escrita com IA e limite diário de uso.",
      ],
      en: [
        "Editor with drafts, scheduling and live SEO analysis.",
        "Six permission levels, from reader to super admin.",
        "Fetches movie data from TMDB and book data from Google Books.",
        "AI writing assistant with a daily usage limit.",
      ],
    },
    tech: ["TypeScript", "Next.js", "React", "Tailwind CSS", "Node.js", "Express", "Zod", "MySQL", "Prisma", "Gemini"],
    cover: img("dopanima/home", 1440, 900, "Página inicial do Dopanima com o post em destaque", "Dopanima home page with the featured post"),
    gallery: [
      img("dopanima/painel", 1440, 900, "Painel com métricas e gráfico de visualizações", "Dashboard with metrics and a views chart"),
      img("dopanima/editor", 1440, 900, "Editor de posts com assistente de IA", "Post editor with AI assistant"),
      img("dopanima/seo", 1440, 900, "Notas de SEO por post", "SEO scores per post"),
      img("dopanima/analytics", 1440, 900, "Relatório de acessos por dia, categoria e dispositivo", "Traffic report by day, category and device"),
      img("dopanima/post", 1440, 900, "Página de um post com a nota do autor", "Post page with the author’s rating"),
    ],
    links: [{ kind: "code", label: CODE, href: `${GH}/Dopanima` }],
  },
  {
    id: "aura",
    name: "A.U.R.A",
    tag: { pt: "Robótica + acessibilidade", en: "Robotics + accessibility" },
    summary: {
      pt: "Mão robótica que traduz voz para Libras, criada para ampliar a acessibilidade.",
      en: "A robotic hand that translates speech into Libras (Brazilian Sign Language), created to improve accessibility.",
    },
    about: {
      pt: [
        "O A.U.R.A une uma mão robótica impressa em 3D ao reconhecimento de voz: a pessoa fala e a mão traduz para Libras. A ideia é aproximar pessoas ouvintes e surdas.",
        "O site, feito em Next.js, apresenta o propósito, a metodologia, as peças e as tecnologias do projeto.",
      ],
      en: [
        "A.U.R.A combines a 3D-printed robotic hand with speech recognition: a person speaks and the hand translates into Libras (Brazilian Sign Language). The idea is to bring hearing and deaf people closer together.",
        "The website, built with Next.js, presents the project’s purpose, methodology, parts and technologies.",
      ],
    },
    role: {
      pt: "Liderei a equipe de Desenvolvimento e Programação e criei o site do projeto, do design à implementação.",
      en: "I led the Development and Programming team and created the project website, from design to implementation.",
    },
    features: {
      pt: ["O site mostra o propósito, a metodologia, a equipe e a galeria de fotos do projeto."],
      en: ["The website shows the project’s purpose, methodology, team and photo gallery."],
    },
    tech: ["Next.js", "Arduino", "Comunicação serial", "Reconhecimento de voz"],
    cover: img("aura/topo", 1264, 472, "Topo do site do A.U.R.A com uma mão robótica", "Top of the A.U.R.A website with a robotic hand"),
    gallery: [img("aura/sobre", 1280, 735, "Página com as peças e tecnologias do A.U.R.A", "Page with the A.U.R.A parts and technologies")],
    links: [{ kind: "demo", label: { pt: "Ver site", en: "View website" }, href: "https://aura-six-khaki.vercel.app/" }],
  },
];
