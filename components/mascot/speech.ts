/** Falas do mascote em PT e EN: até 8 palavras cada. */

export const SPEECH = {
  hello: { pt: "Olá! Quer ver os projetos?", en: "Hi! Want to see the projects?" },
  projects: { pt: "Comece por este aqui.", en: "Start with this one." },
  skills: { pt: "Me ajuda a empilhar?", en: "Help me stack these?" },
  contact: { pt: "Eu levo sua mensagem.", en: "I'll deliver your message." },
  slow: { pt: "Só mais um pouquinho…", en: "Almost there…" },
  sent: { pt: "Mensagem enviada!", en: "Message sent!" },
  failed: { pt: "Não foi. Tenta de novo?", en: "That failed. Try again?" },
  click1: { pt: "Oi! Tudo bem?", en: "Hey! How are you?" },
  click2: { pt: "Isso fez cócegas.", en: "That tickles." },
  click3: { pt: "Bora ver um projeto?", en: "Shall we see a project?" },
  dizzy: { pt: "Opa, fiquei tonto!", en: "Whoa, I'm dizzy!" },
} as const;

export type SpeechKey = keyof typeof SPEECH;

export const CLICKS = ["click1", "click2", "click3"] as const satisfies readonly SpeechKey[];

/** Falas em que o balão é um link para os projetos. */
export const LINKED: ReadonlySet<SpeechKey> = new Set<SpeechKey>(["hello", "click3"]);

/** Sorteia uma fala de clique diferente da anterior. `random` vai de 0 a 1. */
export function pickClick(previous: SpeechKey | null, random: number): SpeechKey {
  const options = CLICKS.filter((key) => key !== previous);
  return options[Math.min(options.length - 1, Math.floor(random * options.length))];
}
