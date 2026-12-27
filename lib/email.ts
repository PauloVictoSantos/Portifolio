/**
 * Ponto único de integração de e-mail.
 *
 * Com RESEND_API_KEY definido, envia via API do Resend (sem SDK — fetch puro).
 * Sem a chave, roda em modo demo: registra no log do servidor e retorna sucesso,
 * para que o fluxo completo (validação → Server Action → animação) funcione em dev.
 */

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
  const to = process.env.CONTACT_TO_EMAIL;

  if (!apiKey || !to) {
    console.info("[contact] modo demo (defina RESEND_API_KEY e CONTACT_TO_EMAIL):", payload);
    return { ok: true };
  }

  try {
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL ?? "Portfólio <onboarding@resend.dev>",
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

export async function subscribeEmail(email: string): Promise<EmailResult> {
  const endpoint = process.env.LIST_ENDPOINT;
  if (!endpoint) {
    console.info("[list] modo demo (defina LIST_ENDPOINT):", email);
    return { ok: true };
  }
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    return { ok: res.ok };
  } catch {
    return { ok: false, error: "network" };
  }
}
