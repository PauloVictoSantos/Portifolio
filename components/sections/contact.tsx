"use client";

import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import { sendContactMessage, subscribeToList } from "@/app/actions/contact";
import { SITE } from "@/content/site";
import { useLang } from "@/lib/i18n";
import { Reveal } from "@/components/interactions/reveal";
import { PaperPlaneSend, type SendStatus } from "@/components/interactions/paper-plane-send";
import { IconArrow, IconCheck } from "@/components/ui/icons";
import { toast } from "@/components/ui/toaster";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

function GooeyListForm() {
  const { t } = useLang();
  const formRef = useRef<HTMLFormElement>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const input = form.elements.namedItem("email") as HTMLInputElement;
    if (!EMAIL_RE.test(input.value)) {
      input.focus();
      toast(t("contact.err"));
      return;
    }
    setBusy(true);
    await subscribeToList({ status: "idle" }, new FormData(form));
    setBusy(false);
    setDone(true);
    setTimeout(() => {
      setDone(false);
      formRef.current?.reset();
    }, 3200);
  };

  return (
    <form
      ref={formRef}
      className={`pf-gooey${done ? " is-done" : ""}`}
      onSubmit={onSubmit}
      noValidate
    >
      <div className="pf-gooey__goo" aria-hidden="true">
        <span className="pf-gooey__pill" />
        <span className="pf-gooey__blob" />
      </div>
      <input
        className="pf-gooey__input"
        type="email"
        name="email"
        required
        placeholder={t("contact.emailPh")}
        aria-label={t("contact.email")}
      />
      <button
        className="pf-gooey__btn"
        type="submit"
        disabled={busy}
        aria-label={t("contact.send")}
      >
        <IconArrow />
      </button>
      <span className="pf-gooey__ok" aria-live="polite">
        {done ? (
          <>
            <IconCheck /> <span>{t("contact.listOk")}</span>
          </>
        ) : null}
      </span>
    </form>
  );
}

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
    <section className="sec" id="contato">
      <div className="container contact-grid">
        <Reveal className="contact-copy">
          <span className="eyebrow pf-label">{t("contact.eyebrow")}</span>
          <h2 className="sec-title">{t("contact.title")}</h2>
          <p className="sec-desc">{t("contact.desc")}</p>
          <span className="contact-list-label pf-label">{t("contact.list")}</span>
          <GooeyListForm />
        </Reveal>

        <Reveal className="contact-form">
          {/* display:contents mantém os campos como filhos diretos do grid */}
          <form
            ref={formRef}
            onSubmit={onSubmit}
            noValidate
            style={{ display: "contents" }}
          >
            <div className="field">
              <label className="pf-label" htmlFor="fName">
                {t("contact.name")}
              </label>
              <input
                id="fName"
                name="name"
                autoComplete="name"
                required
                placeholder={t("contact.namePh")}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            </div>
            <div className="field">
              <label className="pf-label" htmlFor="fEmail">
                {t("contact.email")}
              </label>
              <input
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
            <div className="field">
              <label className="pf-label" htmlFor="fMsg">
                {t("contact.msg")}
              </label>
              <textarea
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
              className="pf-sr"
            />
            {showReceipt ? (
              <div className="pf-receipt">
                <Image src={SITE.authorPhoto} alt="" width={40} height={40} />
                <div>
                  <b>{SITE.author}</b>
                  <small>{t("contact.receipt")}</small>
                </div>
              </div>
            ) : null}
            <div className="form-row">
              <p className="form-note" id="formNote" aria-live="polite" role="status">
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
