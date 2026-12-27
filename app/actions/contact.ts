"use server";

import { sendContactEmail, subscribeEmail } from "@/lib/email";

export interface ContactState {
  status: "idle" | "success" | "error";
  error?: "validation" | "send";
}

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export async function sendContactMessage(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  // honeypot anti-spam: campo invisível que humanos não preenchem
  if (formData.get("company")) return { status: "success" };

  if (!name || !message || !EMAIL_RE.test(email)) {
    return { status: "error", error: "validation" };
  }

  const result = await sendContactEmail({ name, email, message });
  return result.ok ? { status: "success" } : { status: "error", error: "send" };
}

export interface ListState {
  status: "idle" | "success" | "error";
}

export async function subscribeToList(_prev: ListState, formData: FormData): Promise<ListState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!EMAIL_RE.test(email)) return { status: "error" };
  const result = await subscribeEmail(email);
  return { status: result.ok ? "success" : "error" };
}
