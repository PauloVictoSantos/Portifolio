"use client";

import Image from "next/image";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { sendContactMessage, type ContactState } from "@/app/actions/contact";
import { emitContact, type ContactField } from "@/lib/contact-link";
import { SITE } from "@/content/site";
import { useLang, type I18nKey } from "@/lib/i18n";
import { Reveal } from "@/components/interactions/reveal";
import { PaperPlaneSend, type SendStatus } from "@/components/interactions/paper-plane-send";
import { container, eyebrow, grid12, label, secDesc, secTitle, section } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

type FieldErrors = Partial<Record<ContactField, I18nKey>>;
const FIELDS: ContactField[] = ["name", "email", "message"];

function check(field: ContactField, value: string): I18nKey | undefined {
  const text = value.trim();
  if (field === "name") return text ? undefined : "contact.errName";
  if (field === "message") return text ? undefined : "contact.errMsg";
  if (!text) return "contact.errEmail";
  return EMAIL_RE.test(text) ? undefined : "contact.errEmailBad";
}

const FIELD = "grid gap-2";
const FIELD_LABEL = cn(label, "text-ink-muted");
const INPUT =
  "w-full rounded-md border border-border-strong bg-bg px-4 py-3 text-base text-ink transition-[border-color] duration-(--dur-fast) ease-standard placeholder:text-ink-subtle hover:border-ink-muted focus-visible:border-accent-ink focus-visible:outline-offset-2 aria-invalid:border-2 aria-invalid:border-accent-ink";
const ERROR = "text-sm font-bold text-accent-ink";

export function Contact() {
  const { t } = useLang();
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<SendStatus>("idle");
  const [note, setNote] = useState<I18nKey | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [showReceipt, setShowReceipt] = useState(false);
  const resetT = useRef(0);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "pending" || status === "sent") return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const found: FieldErrors = {};
    for (const field of FIELDS) {
      const error = check(field, String(data.get(field) ?? ""));
      if (error) found[field] = error;
    }
    setErrors(found);
    const first = FIELDS.find((field) => found[field]);
    if (first) {
      setNote(null);
      setStatus("idle");
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      emitContact({ type: "invalid", field: first });
      return;
    }
    setNote("contact.sending");
    setStatus("pending");
    window.clearTimeout(resetT.current);
    emitContact({ type: "pending" });

    // sem conexão ou servidor fora do ar, a chamada falha antes de haver resposta
    const result = await sendContactMessage({ status: "idle" }, data).catch((): ContactState => ({ status: "error", error: "send" }));
    emitContact({ type: result.status === "success" ? "sent" : "failed" });
    if (result.status === "success") {
      // só agora o avião voa (sucesso da Server Action)
      setStatus("sent");
      setNote("contact.ok");
      setShowReceipt(true);
      form.reset();
      resetT.current = window.setTimeout(() => setStatus("idle"), 3200);
    } else {
      setStatus("error");
      setNote(result.error === "validation" ? "contact.err" : "contact.fail");
    }
  };

  // o erro some assim que o campo é corrigido
  const recheck = (field: ContactField) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value } = e.currentTarget;
    if (errors[field] && !check(field, value)) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };
  const fieldProps = (field: ContactField) => ({
    name: field,
    required: true,
    "aria-invalid": errors[field] ? (true as const) : undefined,
    "aria-describedby": errors[field] ? `${field}Error` : undefined,
    onChange: recheck(field),
  });
  const errorOf = (field: ContactField) => {
    const key = errors[field];
    return key ? (
      <p className={ERROR} id={`${field}Error`}>
        {t(key)}
      </p>
    ) : null;
  };

  return (
    <section className={section} id="contato">
      <div className={cn(container, grid12, "gap-y-10")}>
        <Reveal className="col-[1/6] max-lg:col-span-full">
          <span className={eyebrow}>{t("contact.eyebrow")}</span>
          <h2 className={cn(secTitle, "mt-4 mb-6")}>{t("contact.title")}</h2>
          <p className={secDesc}>{t("contact.desc")}</p>
        </Reveal>

        <Reveal data-mascot-surface="formulário" className="contact-form col-[7/13] grid gap-5 rounded-xl border border-border bg-surface-1 p-10 max-lg:col-span-full max-md:rounded-lg max-md:p-5">
          {/* display:contents mantém os campos como filhos diretos do grid */}
          <form
            ref={formRef}
            onSubmit={onSubmit}
            noValidate
            className="contents"
          >
            <div className={FIELD}>
              <label className={FIELD_LABEL} htmlFor="fName">
                {t("contact.name")}
              </label>
              <input
                className={INPUT}
                id="fName"
                {...fieldProps("name")}
                autoComplete="name"
                placeholder={t("contact.namePh")}
              />
              {errorOf("name")}
            </div>
            <div className={FIELD}>
              <label className={FIELD_LABEL} htmlFor="fEmail">
                {t("contact.email")}
              </label>
              <input
                className={INPUT}
                id="fEmail"
                {...fieldProps("email")}
                type="email"
                autoComplete="email"
                placeholder={t("contact.emailPh")}
              />
              {errorOf("email")}
            </div>
            <div className={FIELD}>
              <label className={FIELD_LABEL} htmlFor="fMsg">
                {t("contact.msg")}
              </label>
              <textarea
                className={cn(INPUT, "min-h-35 resize-y")}
                id="fMsg"
                {...fieldProps("message")}
                placeholder={t("contact.msgPh")}
              />
              {errorOf("message")}
            </div>
            {/* honeypot anti-spam: display:none tira do teclado e do leitor de tela */}
            <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            {showReceipt ? (
              <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-2 px-4 py-3">
                <Image
                  src={SITE.authorPhoto}
                  alt=""
                  width={40}
                  height={40}
                  className="size-10 rounded-full bg-surface-3 object-cover object-top"
                />
                <div>
                  <b className="text-sm">{SITE.author}</b>
                  <small className="block text-xs font-medium text-ink-muted">{t("contact.receipt")}</small>
                </div>
              </div>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-[13px]/4.5 font-medium text-ink-muted" id="formNote" aria-live="polite" role="status">
                {note ? t(note) : null}
              </p>
              <PaperPlaneSend
                status={status}
                labelSend={t("contact.send")}
                labelSending={t("contact.sending")}
                labelSent={t("contact.sent")}
                labelRetry={t("contact.retry")}
              />
            </div>
          </form>
        </Reveal>
      </div>
    </section>
  );
}
