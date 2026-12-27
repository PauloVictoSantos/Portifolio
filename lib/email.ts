/**
 * Ponto único de integração de e-mail.
 *
 * Com RESEND_API_KEY definido, envia via API do Resend (sem SDK — fetch puro).
 * Sem a chave, retorna erro: a tela nunca confirma uma mensagem que não foi enviada.
 */

import { SITE } from "@/content/site";

export interface ContactPayload {
  name: string;
  email: string;
  message: string;
}

export interface EmailResult {
  ok: boolean;
  error?: string;
}

const RESEND_URL = "https://api.resend.com/emails";

export async function sendContactEmail(payload: ContactPayload): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL || SITE.contactEmail;

  if (!apiKey) {
    console.error("[contact] RESEND_API_KEY não definida: mensagem não enviada.");
    return { ok: false, error: "not-configured" };
  }

  try {
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || "Portfólio <onboarding@resend.dev>",
        to: [to],
        reply_to: payload.email,
        subject: `Portfólio — ${payload.name}`,
        text: `${payload.message}\n\n${payload.name} <${payload.email}>`,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error("[contact] falha no envio:", res.status, body);
      return { ok: false, error: `Resend ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    console.error("[contact] erro de rede:", err);
    return { ok: false, error: "network" };
  }
}
