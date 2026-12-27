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
    "nav.work": "Work",
    "nav.projects": "Projetos",
    "nav.skills": "Skills",
    "nav.contact": "Contato",
    theme: "Alternar tema",
    menu: "Menu",
    close: "Fechar",
    "hero.t1":
      "Backend, frontend e testes — construo o sistema inteiro, do banco de dados à interface.",
    "hero.t2": "Desenvolvedor de software<br><b>Manaus, AM</b>",
    "hero.t3": "<b>#OpenToWork</b><br>Disponível para vagas",
    "cta.talk": "Fale comigo",
    "work.eyebrow": "02 — Work",
    "work.title": "Sistema completo",
    "work.desc":
      "App mobile, site e o backend que sustenta os dois. É assim que eu penso um produto: de ponta a ponta.",
    "work.mobile": "App mobile",
    "work.tablet": "Tablet",
    "work.site": "Site / painel web",
    "work.before": "Antes",
    "work.after": "Depois",
    "work.compare": "Comparar antes e depois",
    "work.drag": "Arraste para comparar",
    "work.bp": "arquitetura de backend",
    "about.eyebrow": "01 — Sobre",
    "about.title": "Sobre mim",
    "about.lead":
      "Sou desenvolvedor de software em Manaus. Trabalho <em>do banco de dados à interface</em> — APIs, regras de negócio, telas e testes — e gosto de entregar o sistema inteiro funcionando.",
    "about.f1t": "Formação",
    "about.f1": "Engenharia da Computação<small>Centro Universitário Fametro</small>",
    "about.f2t": "Experiência",
    "about.f2":
      "Estágio na EMBRAPII · nov/2022 – nov/2023<small>Liderei a equipe de desenvolvimento com Figma, Node.js, TypeScript e React.</small>",
    "about.f3t": "Foco",
    "about.f3":
      "Backend, frontend e testes<small>Next.js, TypeScript, Node.js e bancos de dados.</small>",
    "about.f4t": "Local",
    "about.f4": "Manaus, AM<small>#OpenToWork — presencial ou remoto.</small>",
    "proj.eyebrow": "03 — Projetos",
    "proj.title": "Projetos",
    "proj.desc": "Uma seleção do que construí — role para empilhar.",
    "proj.demo": "Ver demo",
    "proj.repo": "Repositório",
    "proj.soon": "Em breve",
    "proj.ph": "Placeholder · captura 16:10",
    "proj.search": "Filtrar projetos…",
    "proj.searchLabel": "Filtrar projetos por nome ou tecnologia",
    "proj.empty": "Nenhum projeto corresponde ao filtro.",
    "skills.eyebrow": "04 — Skills",
    "skills.title": "Skills",
    "skills.desc":
      "Minha stack em camadas: da base que estrutura tudo até o que coloca o sistema no ar.",
    "skills.hint":
      "Escolha uma camada ou clique em um cubo para ver o que é cada tecnologia, onde e como eu usei.",
    "skills.what": "O que é",
    "skills.layers": "Camadas da pirâmide",
    "skills.projects": "Projetos",
    "skills.how": "Como usei",
    "skills.replay": "Jogar de novo",
    "contact.eyebrow": "05 — Contato",
    "contact.title": "Fale comigo",
    "contact.desc":
      "Tem uma vaga ou um projeto? Mande uma mensagem — respondo em até 24 horas.",
    "contact.list": "Receba meu CV por e-mail",
    "contact.listOk": "Na lista",
    "contact.email": "E-mail",
    "contact.emailPh": "seu@email.com",
    "contact.name": "Nome",
    "contact.namePh": "Seu nome",
    "contact.msg": "Mensagem",
    "contact.msgPh": "Conte sobre a vaga ou o projeto",
    "contact.send": "Enviar",
    "contact.sending": "Enviando…",
    "contact.sent": "Enviado",
    "contact.retry": "Reenviar",
    "contact.err": "Preencha nome, e-mail válido e mensagem.",
    "contact.fail": "Não foi possível enviar. Tente de novo.",
    "contact.ok": "Mensagem enviada. Obrigado!",
    "contact.receipt": "Recebi sua mensagem — respondo em até 24h.",
    "foot.made": "Feito com Noto Sans e um roxo só",
    "foot.top": "Voltar ao topo ↑",
    online: "online agora",
    "chat.title": "Fale comigo",
    "chat.status": "Respondo em até 24h",
    "chat.msg": "Oi! Está contratando ou quer conversar sobre um projeto?",
    "chat.go": "Mandar mensagem",
    "chat.open": "Abrir chat",
    "cv.missing": "CV ainda não adicionado (content/site.ts).",
    skip: "Pular para o conteúdo",
  },
  en: {
    "nav.home": "Home",
    "nav.about": "About",
    "nav.work": "Work",
    "nav.projects": "Projects",
    "nav.skills": "Skills",
    "nav.contact": "Contact",
    theme: "Toggle theme",
    menu: "Menu",
    close: "Close",
    "hero.t1":
      "Backend, frontend and testing — I build the whole system, from the database to the interface.",
    "hero.t2": "Software developer<br><b>Manaus, Brazil</b>",
    "hero.t3": "<b>#OpenToWork</b><br>Available for roles",
    "cta.talk": "Let’s talk",
    "work.eyebrow": "02 — Work",
    "work.title": "Full system",
    "work.desc":
      "Mobile app, website and the backend behind both. That is how I think about a product: end to end.",
    "work.mobile": "Mobile app",
    "work.tablet": "Tablet",
    "work.site": "Website / web dashboard",
    "work.before": "Before",
    "work.after": "After",
    "work.compare": "Compare before and after",
    "work.drag": "Drag to compare",
    "work.bp": "backend architecture",
    "about.eyebrow": "01 — About",
    "about.title": "About me",
    "about.lead":
      "I’m a software developer in Manaus, Brazil. I work <em>from the database to the interface</em> — APIs, business logic, screens and tests — and I like shipping the whole system working.",
    "about.f1t": "Education",
    "about.f1": "Computer Engineering<small>Centro Universitário Fametro</small>",
    "about.f2t": "Experience",
    "about.f2":
      "Internship at EMBRAPII · Nov 2022 – Nov 2023<small>Led the development team with Figma, Node.js, TypeScript and React.</small>",
    "about.f3t": "Focus",
    "about.f3":
      "Backend, frontend and testing<small>Next.js, TypeScript, Node.js and databases.</small>",
    "about.f4t": "Location",
    "about.f4": "Manaus, Brazil<small>#OpenToWork — on-site or remote.</small>",
    "proj.eyebrow": "03 — Projects",
    "proj.title": "Projects",
    "proj.desc": "A selection of what I have built — scroll to stack.",
    "proj.demo": "Live demo",
    "proj.repo": "Repository",
    "proj.soon": "Coming soon",
    "proj.ph": "Placeholder · 16:10 screenshot",
    "proj.search": "Filter projects…",
    "proj.searchLabel": "Filter projects by name or technology",
    "proj.empty": "No project matches the filter.",
    "skills.eyebrow": "04 — Skills",
    "skills.title": "Skills",
    "skills.desc":
      "My stack in layers: from the base that structures everything to what puts the system live.",
    "skills.hint":
      "Pick a layer or click a cube to see what each technology is, where and how I used it.",
    "skills.what": "What it is",
    "skills.layers": "Pyramid layers",
    "skills.projects": "Projects",
    "skills.how": "How I used it",
    "skills.replay": "Throw again",
    "contact.eyebrow": "05 — Contact",
    "contact.title": "Let’s talk",
    "contact.desc":
      "Hiring or have a project? Send a message — I reply within 24 hours.",
    "contact.list": "Get my CV by email",
    "contact.listOk": "You’re in",
    "contact.email": "Email",
    "contact.emailPh": "you@email.com",
    "contact.name": "Name",
    "contact.namePh": "Your name",
    "contact.msg": "Message",
    "contact.msgPh": "Tell me about the role or project",
    "contact.send": "Send",
    "contact.sending": "Sending…",
    "contact.sent": "Sent",
    "contact.retry": "Try again",
    "contact.err": "Please fill in your name, a valid email and a message.",
    "contact.fail": "The message could not be sent. Please try again.",
    "contact.ok": "Message sent. Thank you!",
    "contact.receipt": "Got your message — I reply within 24h.",
    "foot.made": "Made with Noto Sans and a single purple",
    "foot.top": "Back to top ↑",
    online: "online now",
    "chat.title": "Let’s talk",
    "chat.status": "I reply within 24h",
    "chat.msg": "Hi! Are you hiring or want to talk about a project?",
    "chat.go": "Send a message",
    "chat.open": "Open chat",
    "cv.missing": "CV not added yet (content/site.ts).",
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
