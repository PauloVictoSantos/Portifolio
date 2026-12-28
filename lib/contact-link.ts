/** Ponte entre o formulário de contato e o mascote: o formulário avisa, e não espera resposta. */

export type ContactField = "name" | "email" | "message";

export type ContactEvent =
  | { type: "invalid"; field: ContactField }
  | { type: "pending" }
  | { type: "sent" }
  | { type: "failed" };

const listeners = new Set<(event: ContactEvent) => void>();

export function emitContact(event: ContactEvent): void {
  listeners.forEach((fn) => fn(event));
}

export function subscribeContact(fn: (event: ContactEvent) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
