"use client";

import { useMedia } from "@/lib/use-media";

export function useReducedMotion(): boolean {
  return useMedia("(prefers-reduced-motion: reduce)");
}
