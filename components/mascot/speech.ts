/** Falas do mascote em PT e EN: até 8 palavras cada. */

export const SPEECH = {
  slow: { pt: "Só mais um pouquinho…", en: "Almost there…" },
  sent: { pt: "Mensagem enviada!", en: "Message sent!" },
  failed: { pt: "Não foi. Tenta de novo?", en: "That failed. Try again?" },
} as const;

export type SpeechKey = keyof typeof SPEECH;
