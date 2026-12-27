"use client";

import { useSyncExternalStore } from "react";

/** Escolha de esconder o mascote. Sem armazenamento disponível, vale só enquanto a página está aberta. */

const KEY = "pf-mascot";
const listeners = new Set<() => void>();
let hidden: boolean | null = null;

export function isMascotHidden(): boolean {
  if (hidden === null) {
    try {
      hidden = localStorage.getItem(KEY) === "off";
    } catch {
      hidden = false;
    }
  }
  return hidden;
}

export function setMascotHidden(value: boolean): void {
  hidden = value;
  try {
    localStorage.setItem(KEY, value ? "off" : "on");
  } catch {
    /* armazenamento indisponível */
  }
  listeners.forEach((fn) => fn());
}

export function subscribeMascot(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export const useMascotHidden = () => useSyncExternalStore(subscribeMascot, isMascotHidden, () => false);
