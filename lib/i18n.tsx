"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type Lang = "pt" | "en";

const DICT = {
  pt: {
    "nav.home": "Início",
    "nav.about": "Sobre",
    "nav.projects": "Projetos",
    "nav.skills": "Skills",
    "nav.contact": "Contato",
    theme: "Alternar tema",
    menu: "Menu",
    "mascot.hide": "Esconder mascote",
    "mascot.show": "Mostrar mascote",
    close: "Fechar",
    "hero.t1": "Crio aplicações web do banco de dados à tela, com Next.js, Node.js e TypeScript.",
    "hero.word": "Portfólio",
    "hero.t2": "Desenvolvedor Full Stack Júnior<br><b>Manaus, AM</b>",
    "hero.t3": "<b>#OpenToWork</b><br>Disponível para vagas",
    "cta.talk": "Fale comigo",
    "about.eyebrow": "01 Sobre",
    "about.title": "Sobre mim",
    "proj.eyebrow": "04 Projetos",
    "proj.title": "Projetos",
    "proj.desc": "Cinco projetos que ajudei a construir, de finanças pessoais a robótica. Passe as telas ou clique em uma delas para ver todas e ler a descrição completa.",
    "skills.eyebrow": "05 Skills",
    "skills.title": "Skills",
    "skills.desc": "As tecnologias que uso nos meus projetos, da base ao topo da pirâmide. Clique em um cubo para saber o que é, onde e como usei.",
    "skills.hint": "Escolha uma camada ou um cubo da pirâmide.",
    "skills.what": "O que é",
    "skills.layers": "Camadas da pirâmide",
    "skills.projects": "Projetos",
    "skills.how": "Como usei",
    "skills.replay": "Jogar de novo",
    "contact.eyebrow": "06 Contato",
    "contact.title": "Fale comigo",
    "contact.desc": "Tem uma vaga ou uma ideia que precisa sair do papel? Conte o que você procura em poucas linhas. Respondo em até 24 horas.",
    "contact.email": "E-mail",
    "contact.emailPh": "voce@empresa.com",
    "contact.name": "Nome",
    "contact.namePh": "Seu nome",
    "contact.msg": "Mensagem",
    "contact.msgPh": "Conte sobre a vaga ou o projeto",
    "contact.send": "Enviar",
    "contact.sending": "Enviando…",
    "contact.sent": "Enviado",
    "contact.retry": "Reenviar",
    "contact.err": "Preencha nome, e-mail válido e mensagem.",
    "contact.errName": "Escreva seu nome.",
    "contact.errEmail": "Escreva seu e-mail.",
    "contact.errEmailBad": "Confira o e-mail. Ele deve ser parecido com voce@empresa.com.",
    "contact.errMsg": "Escreva sua mensagem.",
    "hero.social": "Redes sociais",
    "meta.title": "Paulo Victor | Desenvolvedor Full Stack em Manaus",
    "nf.title": "Página não encontrada",
    "nf.desc": "Este endereço mudou ou não existe.",
    "nf.home": "Voltar ao início",
    "contact.fail": "Não foi possível enviar. Tente de novo ou me chame no LinkedIn.",
    "contact.ok": "Mensagem enviada. Obrigado!",
    "contact.receipt": "Recebi sua mensagem. Respondo em até 24h.",
    "foot.made": "Feito com Noto Sans e um roxo só",
    "foot.top": "Voltar ao topo ↑",
    "nav.xp": "Experiência",
    "hero.role": "Desenvolvedor Full Stack Júnior",
    "xp.eyebrow": "03 Experiência",
    "xp.title": "Experiência",
    "xp.now": "Atual",
    "xp.tax": "Secretaria de Tributos de Presidente Figueiredo",
    "xp.taxText": "Hoje trabalho com análise de dados e desenvolvimento de sistemas na Secretaria de Tributos.",
    "xp.embDate": "nov. de 2022 – nov. de 2023",
    "xp.emb": "Estagiário, EMBRAPII",
    "xp.embPlace": "Manaus, presencial",
    "xp.emb1": "Liderei a equipe de desenvolvimento usando metodologias ágeis.",
    "xp.emb2": "Participei da criação das telas no Figma até a construção dos sistemas em Node.js, TypeScript e React: dashboards, login e cadastros.",
    "xp.emb3": "Certificado do programa Capacitação 4.0 (IFAM/EMBRAPII), com foco em liderança, inteligência emocional e pensamento crítico.",
    "edu.date": "mar. de 2025 – atual",
    "edu.course": "Engenharia da Computação",
    "edu.school": "Centro Universitário Fametro",
    "about.p1": "Sou o Paulo Victor, desenvolvedor full stack em Manaus e estudante de Engenharia da Computação na Fametro. Gosto de criar soluções para problemas que eu mesmo vivi: o Pluto nasceu das planilhas que eu vivia esquecendo de preencher.",
    "about.p2": "Hoje trabalho com análise de dados e desenvolvimento de sistemas na Secretaria de Tributos. Antes, fiz estágio na EMBRAPII, onde liderei a equipe de desenvolvimento.",
    "about.p3": "Busco uma vaga júnior, presencial em Manaus ou remota.",
    "about.f1t": "Formação",
    "about.f2t": "Cidade",
    "about.f2": "Manaus, AM",
    "about.f3t": "Busco",
    "about.f3": "Vaga júnior, presencial em Manaus ou remota",
    "proj.view": "Ver telas",
    "proj.role": "O que eu fiz",
    "proj.tech": "Tecnologias",
    "proj.does": "O que faz",
    "proj.screens": "Telas",
    "nav.work": "Work",
    "work.eyebrow": "02 Work",
    "work.title": "Sistema completo",
    "work.desc": "App mobile, site e o backend que sustenta os dois. É assim que eu penso um produto: de ponta a ponta. O Nimbus é um exemplo, com dados fictícios. A arquitetura é a do Pluto, meu app de finanças.",
    "work.mobile": "App mobile",
    "work.tablet": "Tablet",
    "work.site": "Site / painel web",
    "work.before": "Antes",
    "work.after": "Depois",
    "work.compare": "Comparar antes e depois",
    "work.drag": "Arraste para comparar",
    "work.bp": "Arquitetura do Pluto",
    "work.bpAlt": "O navegador acessa o site em Next.js, que repassa os pedidos para a API em Fastify. A API usa um motor financeiro, o agente Plutão e a sincronização automática, e fala com MongoDB, Stripe, SEFAZ, Gemini e Pluggy. O GitHub Actions roda os testes e o backup diário.",
    "about.desc": "Quem eu sou, o que faço hoje e a vaga que procuro.",
    "xp.desc": "Meu trabalho atual, o estágio em que liderei uma equipe e minha formação.",
    "proj.about": "Sobre o projeto",
    "proj.open": "Ver todas as telas",
    "proj.prev": "Tela anterior",
    "proj.next": "Próxima tela",
    skip: "Pular para o conteúdo",
  },
  en: {
    "nav.home": "Home",
    "nav.about": "About",
    "nav.projects": "Projects",
    "nav.skills": "Skills",
    "nav.contact": "Contact",
    theme: "Toggle theme",
    menu: "Menu",
    "mascot.hide": "Hide mascot",
    "mascot.show": "Show mascot",
    close: "Close",
    "hero.t1": "I build web applications from the database to the screen, with Next.js, Node.js and TypeScript.",
    "hero.word": "Portfolio",
    "hero.t2": "Junior Full Stack Developer<br><b>Manaus, Brazil</b>",
    "hero.t3": "<b>#OpenToWork</b><br>Available for roles",
    "cta.talk": "Let’s talk",
    "about.eyebrow": "01 About",
    "about.title": "About me",
    "proj.eyebrow": "04 Projects",
    "proj.title": "Projects",
    "proj.desc": "Five projects I helped build, from personal finance to robotics. Browse the screens, or click one to see them all and read the full description.",
    "skills.eyebrow": "05 Skills",
    "skills.title": "Skills",
    "skills.desc": "The technologies I use in my projects, from the base to the top of the pyramid. Click a cube to see what it is, where and how I used it.",
    "skills.hint": "Pick a layer or a cube from the pyramid.",
    "skills.what": "What it is",
    "skills.layers": "Pyramid layers",
    "skills.projects": "Projects",
    "skills.how": "How I used it",
    "skills.replay": "Throw again",
    "contact.eyebrow": "06 Contact",
    "contact.title": "Let’s talk",
    "contact.desc": "Do you have a role, or an idea you want to bring to life? Tell me what you need in a few lines. I reply within 24 hours.",
    "contact.email": "Email",
    "contact.emailPh": "you@company.com",
    "contact.name": "Name",
    "contact.namePh": "Your name",
    "contact.msg": "Message",
    "contact.msgPh": "Tell me about the role or project",
    "contact.send": "Send",
    "contact.sending": "Sending…",
    "contact.sent": "Sent",
    "contact.retry": "Try again",
    "contact.err": "Please fill in your name, a valid email and a message.",
    "contact.errName": "Enter your name.",
    "contact.errEmail": "Enter your email.",
    "contact.errEmailBad": "Check your email. It should look like you@company.com.",
    "contact.errMsg": "Enter your message.",
    "hero.social": "Social links",
    "meta.title": "Paulo Victor | Full Stack Developer in Manaus",
    "nf.title": "Page not found",
    "nf.desc": "This address has changed or does not exist.",
    "nf.home": "Back to home",
    "contact.fail": "The message could not be sent. Try again or reach me on LinkedIn.",
    "contact.ok": "Message sent. Thank you!",
    "contact.receipt": "Got your message. I reply within 24h.",
    "foot.made": "Made with Noto Sans and a single purple",
    "foot.top": "Back to top ↑",
    "nav.xp": "Experience",
    "hero.role": "Junior Full Stack Developer",
    "xp.eyebrow": "03 Experience",
    "xp.title": "Experience",
    "xp.now": "Current",
    "xp.tax": "Presidente Figueiredo Tax Department",
    "xp.taxText": "I currently work with data analysis and systems development at the city tax department.",
    "xp.embDate": "Nov 2022 – Nov 2023",
    "xp.emb": "Intern, EMBRAPII",
    "xp.embPlace": "Manaus, on-site",
    "xp.emb1": "Led the development team using agile methods.",
    "xp.emb2": "Worked from screen design in Figma to building the systems in Node.js, TypeScript and React: dashboards, login and registration.",
    "xp.emb3": "Certificate from the Capacitação 4.0 program (IFAM/EMBRAPII), focused on leadership, emotional intelligence and critical thinking.",
    "edu.date": "Mar 2025 – present",
    "edu.course": "Computer Engineering",
    "edu.school": "Centro Universitário Fametro",
    "about.p1": "I’m Paulo Victor, a full stack developer in Manaus, Brazil, studying Computer Engineering at Fametro. I like building solutions to problems I have lived through: Pluto was born from the spreadsheets I kept forgetting to fill in.",
    "about.p2": "I currently work with data analysis and systems development at the city tax department. Before that, I was an intern at EMBRAPII, where I led the development team.",
    "about.p3": "I’m looking for a junior role, on-site in Manaus or remote.",
    "about.f1t": "Education",
    "about.f2t": "City",
    "about.f2": "Manaus, Brazil",
    "about.f3t": "Looking for",
    "about.f3": "Junior role, on-site in Manaus or remote",
    "proj.view": "View screens",
    "proj.role": "What I did",
    "proj.tech": "Technologies",
    "proj.does": "What it does",
    "proj.screens": "Screens",
    "nav.work": "Work",
    "work.eyebrow": "02 Work",
    "work.title": "Full system",
    "work.desc": "Mobile app, website and the backend behind both. That is how I think about a product: end to end. Nimbus is an example, with fictional data. The architecture is the real one from Pluto, my finance app.",
    "work.mobile": "Mobile app",
    "work.tablet": "Tablet",
    "work.site": "Website / web dashboard",
    "work.before": "Before",
    "work.after": "After",
    "work.compare": "Compare before and after",
    "work.drag": "Drag to compare",
    "work.bp": "Pluto architecture",
    "work.bpAlt": "The browser opens the Next.js website, which forwards requests to the Fastify API. The API uses a finance engine, the Plutão agent and automatic sync, and talks to MongoDB, Stripe, SEFAZ, Gemini and Pluggy. GitHub Actions runs the tests and the daily backup.",
    "about.desc": "Who I am, what I do today and the role I’m looking for.",
    "xp.desc": "My current job, the internship where I led a team, and my education.",
    "proj.about": "About the project",
    "proj.open": "View all screens",
    "proj.prev": "Previous screen",
    "proj.next": "Next screen",
    skip: "Skip to content",
  },
} as const;

export type I18nKey = keyof (typeof DICT)["pt"];

interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: I18nKey) => string;
}

const LangContext = createContext<LangContextValue | null>(null);

/* idioma como "external store" (hidrata do localStorage sem setState em efeito) */
const langListeners = new Set<() => void>();
let langValue: Lang | null = null;

function readLang(): Lang {
  if (langValue === null) {
    try {
      const stored = localStorage.getItem("pf-lang");
      langValue = stored === "en" ? "en" : "pt";
    } catch {
      langValue = "pt";
    }
  }
  return langValue;
}
function writeLang(next: Lang): void {
  langValue = next;
  try {
    localStorage.setItem("pf-lang", next);
  } catch {
    /* armazenamento indisponível */
  }
  langListeners.forEach((fn) => fn());
}
function subscribeLang(onChange: () => void): () => void {
  langListeners.add(onChange);
  return () => langListeners.delete(onChange);
}

export function LangProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribeLang, readLang, () => "pt" as Lang);

  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : "pt-BR";
  }, [lang]);

  const setLang = useCallback((next: Lang) => writeLang(next), []);

  const t = useCallback((key: I18nKey) => DICT[lang][key] ?? DICT.pt[key], [lang]);

  return (
    <LangContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang deve ser usado dentro de <LangProvider>");
  return ctx;
}
