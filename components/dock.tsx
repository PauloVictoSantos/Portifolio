"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { IconArrow, IconChat } from "@/components/ui/icons";
import { btn } from "@/components/ui/styles";

/** Contador de presença: WebSocket se configurado; senão, abas abertas neste navegador. */
function useOnlineCount(): number {
  const [count, setCount] = useState(1);

  useEffect(() => {
    if (!("BroadcastChannel" in window)) return;
    const id = Math.random().toString(36).slice(2);
    const peers = new Map<string, number>();
    const ch = new BroadcastChannel("pf-presence");
    const tick = () => {
      ch.postMessage(id);
      const now = Date.now();
      for (const [k, v] of peers) if (now - v > 5000) peers.delete(k);
      setCount(peers.size + 1);
    };
    ch.onmessage = (e) => {
      peers.set(String(e.data), Date.now());
    };
    tick();
    const interval = window.setInterval(tick, 2000);
    return () => {
      window.clearInterval(interval);
      ch.close();
    };
  }, []);

  return count;
}

export function Dock() {
  const { t } = useLang();
  const count = useOnlineCount();
  const [open, setOpen] = useState(false);
  const [badge, setBadge] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".pf-chat")) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, []);

  const toggle = () => {
    setOpen((o) => !o);
    setBadge(false);
  };

  return (
    <div className="fixed right-8 bottom-8 z-(--z-nav) flex animate-hero-up items-center gap-3 max-md:right-4 max-md:bottom-6" ref={rootRef}>
      <div className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-glass px-4 text-[13px]/none font-medium text-ink-muted backdrop-blur-md" aria-live="polite">
        <span className="relative size-2 rounded-full bg-success after:absolute after:inset-0 after:animate-online after:rounded-full after:bg-success motion-reduce:after:hidden" />
        <span>
          <b className="text-ink tabular-nums">{count}</b> <span className="max-md:hidden">{t("online")}</span>
        </span>
      </div>
      <div className="pf-chat relative">
        <div className="absolute right-0 bottom-[calc(100%+12px)] z-(--z-chat) w-[min(320px,calc(100vw-32px))] rounded-lg border border-border bg-surface-1 p-4 shadow-raised" id="chatPanel" hidden={!open}>
          <div className="mb-3 flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full border border-dashed border-border-strong text-[11px]/none font-black">
              PV
            </span>
            <div>
              <b className="text-[15px]/5">{t("chat.title")}</b>
              <small className="block text-xs font-medium text-ink-muted">{t("chat.status")}</small>
            </div>
          </div>
          <p className="mb-3 rounded-lg rounded-bl-sm bg-surface-2 px-4 py-3 text-sm">{t("chat.msg")}</p>
          <a
            className={btn("primary", "sm")}
            href="#contato"
            onClick={() => {
              setOpen(false);
              setTimeout(() => {
                document.getElementById("fName")?.focus({ preventScroll: true });
              }, 600);
            }}
          >
            <span>{t("chat.go")}</span> <IconArrow />
          </a>
        </div>
        <button
          className="grid size-13 cursor-pointer place-items-center rounded-full bg-accent text-on-accent transition-[background-color,box-shadow,translate] duration-(--dur-base) ease-standard hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-halo"
          type="button"
          aria-expanded={open}
          aria-controls="chatPanel"
          aria-label={t("chat.open")}
          onClick={toggle}
        >
          <IconChat className="size-5.5" />
          {badge ? <span className="absolute -top-0.5 -right-0.5 h-4.5 min-w-4.5 rounded-full bg-ink px-[5px] text-center text-[11px]/4.5 font-bold text-bg">1</span> : null}
        </button>
      </div>
    </div>
  );
}
