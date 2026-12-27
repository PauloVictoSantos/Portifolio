"use client";

import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import { sendContactMessage } from "@/app/actions/contact";
import { SITE } from "@/content/site";
import { useLang } from "@/lib/i18n";
import { Reveal } from "@/components/interactions/reveal";
import { PaperPlaneSend, type SendStatus } from "@/components/interactions/paper-plane-send";
import { container, eyebrow, grid12, label, secDesc, secTitle, section } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

const FIELD = "grid gap-2";
const FIELD_LABEL = cn(label, "text-ink-muted");
const INPUT =
  "w-full rounded-md border border-border-strong bg-bg px-4 py-3 text-base text-ink transition-[border-color] duration-(--dur-fast) ease-standard placeholder:text-ink-subtle hover:border-ink-muted focus-visible:border-accent-ink focus-visible:outline-offset-2";

export function Contact() {
  const { t } = useLang();
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<SendStatus>("idle");
  const [note, setNote] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const resetT = useRef(0);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "pending" || status === "sent") return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();

    if (!name || !message || !EMAIL_RE.test(email)) {
      setInvalid(true);
      setNote(t("contact.err"));
      return;
    }
    setInvalid(false);
    setNote(t("contact.sending"));
    setStatus("pending");
    window.clearTimeout(resetT.current);

    const result = await sendContactMessage({ status: "idle" }, data);
    if (result.status === "success") {
      // só agora o avião voa (sucesso da Server Action)
      setStatus("sent");
      setNote(t("contact.ok"));
      setShowReceipt(true);
      form.reset();
      resetT.current = window.setTimeout(() => setStatus("idle"), 3200);
    } else {
      setStatus("error");
      setNote(result.error === "validation" ? t("contact.err") : t("contact.fail"));
    }
  };

  const describedBy = invalid || status === "error" ? "formNote" : undefined;

  return (
    <section className={section} id="contato">
      <div className={cn(container, grid12, "gap-y-10")}>
        <Reveal className="col-[1/6] max-lg:col-span-full">
          <span className={eyebrow}>{t("contact.eyebrow")}</span>
          <h2 className={cn(secTitle, "mt-4 mb-6")}>{t("contact.title")}</h2>
          <p className={secDesc}>{t("contact.desc")}</p>
        </Reveal>

        <Reveal className="contact-form col-[7/13] grid gap-5 rounded-xl border border-border bg-surface-1 p-10 max-lg:col-span-full max-md:rounded-lg max-md:p-5">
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
                name="name"
                autoComplete="name"
                required
                placeholder={t("contact.namePh")}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            </div>
            <div className={FIELD}>
              <label className={FIELD_LABEL} htmlFor="fEmail">
                {t("contact.email")}
              </label>
              <input
                className={INPUT}
                id="fEmail"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder={t("contact.emailPh")}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            </div>
            <div className={FIELD}>
              <label className={FIELD_LABEL} htmlFor="fMsg">
                {t("contact.msg")}
              </label>
              <textarea
                className={cn(INPUT, "min-h-35 resize-y")}
                id="fMsg"
                name="message"
                required
                placeholder={t("contact.msgPh")}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            </div>
            {/* honeypot anti-spam — invisível e fora da ordem de tabulação */}
            <input
              type="text"
              name="company"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="sr-only"
            />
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
                {note}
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
