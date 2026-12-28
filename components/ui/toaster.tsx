"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const TOAST_EVENT = "pf-toast";

/** Dispara o toast de qualquer lugar do client. */
export function toast(message: string): void {
  window.dispatchEvent(new CustomEvent<string>(TOAST_EVENT, { detail: message }));
}

export function Toaster() {
  const [message, setMessage] = useState("");
  const [on, setOn] = useState(false);
  const timer = useRef<number>(0);

  useEffect(() => {
    const onToast = (e: Event) => {
      setMessage((e as CustomEvent<string>).detail);
      setOn(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setOn(false), 2600);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => {
      window.removeEventListener(TOAST_EVENT, onToast);
      window.clearTimeout(timer.current);
    };
  }, []);

  return (
    <div
      className={cn(
        "pointer-events-none fixed bottom-24 left-1/2 z-(--z-chat) -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-bg",
        "transition-[opacity,translate] duration-(--dur-base) ease-spring",
        on ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0",
      )}
      role="status"
      aria-live="polite"
    >
      {message}
    </div>
  );
}
