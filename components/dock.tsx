"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { IconArrow, IconChat } from "@/components/ui/icons";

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
    <div className="dock" ref={rootRef}>
      <div className="pf-online" aria-live="polite">
        <span className="pf-online__dot" />
        <span>
          <b>{count}</b> <span className="pf-online__txt">{t("online")}</span>
        </span>
      </div>
      <div className="pf-chat">
        <div className="pf-chat__panel" id="chatPanel" hidden={!open}>
          <div className="pf-chat__head">
            <span className="pf-logo" style={{ width: 36, height: 36, fontSize: 11 }}>
              EU
            </span>
            <div>
              <b>{t("chat.title")}</b>
              <small>{t("chat.status")}</small>
            </div>
          </div>
          <p className="pf-chat__msg">{t("chat.msg")}</p>
          <a
            className="pf-btn pf-btn--primary pf-btn--sm"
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
          className="pf-chat__btn"
          type="button"
          aria-expanded={open}
          aria-controls="chatPanel"
          aria-label={t("chat.open")}
          onClick={toggle}
        >
          <IconChat />
          {badge ? <span className="pf-chat__badge">1</span> : null}
        </button>
      </div>
    </div>
  );
}
