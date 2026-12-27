"use client";

import { useEffect, useRef, useState } from "react";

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
    <div className={`toast${on ? " is-on" : ""}`} role="status" aria-live="polite">
      {message}
    </div>
  );
}
