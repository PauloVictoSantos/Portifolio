"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type CSSProperties,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { IconLeftRight } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

const TAG =
  "swarm-hide absolute top-2 z-2 rounded-sm bg-glass px-2 py-0.5 text-[10px]/4 font-bold tracking-[.12em] text-ink uppercase";

export interface CompareSliderHandle {
  /** Define a posição (0–100) imediatamente. */
  setPos: (value: number) => void;
  /** Anima a posição até o valor (0–100). */
  tweenTo: (value: number, duration?: number) => void;
}

interface CompareSliderProps {
  before: ReactNode;
  after: ReactNode;
  labelBefore: string;
  labelAfter: string;
  /** Rótulo acessível do controle deslizante. */
  ariaLabel: string;
  className?: string;
  rootRef?: RefObject<HTMLDivElement | null>;
  apiRef?: Ref<CompareSliderHandle>;
}

/**
 * Slider de comparação antes/depois (equivalente ao Aceternity Compare Slider),
 * com o visual do design. Acessível por teclado/toque via <input type="range">.
 */
export function CompareSlider({
  before,
  after,
  labelBefore,
  labelAfter,
  ariaLabel,
  className,
  rootRef,
  apiRef,
}: CompareSliderProps) {
  const localRef = useRef<HTMLDivElement | null>(null);
  const rangeRef = useRef<HTMLInputElement | null>(null);
  const posRef = useRef(50);
  const rafRef = useRef(0);

  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      localRef.current = node;
      if (rootRef) rootRef.current = node;
    },
    [rootRef],
  );

  const setPos = useCallback((value: number) => {
    const v = Math.max(0, Math.min(100, value));
    posRef.current = v;
    localRef.current?.style.setProperty("--pos", `${v}%`);
    if (rangeRef.current) rangeRef.current.value = String(v);
  }, []);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  useImperativeHandle(
    apiRef,
    () => ({
      setPos: (value: number) => {
        cancelAnimationFrame(rafRef.current);
        setPos(value);
      },
      tweenTo: (value: number, duration = 0.9) => {
        cancelAnimationFrame(rafRef.current);
        const from = posRef.current;
        const start = performance.now();
        const frame = (now: number) => {
          const k = Math.min(1, Math.max(0, (now - start) / (duration * 1000)));
          setPos(from + (value - from) * (1 - (1 - k) ** 4));
          if (k < 1) rafRef.current = requestAnimationFrame(frame);
        };
        rafRef.current = requestAnimationFrame(frame);
      },
    }),
    [setPos],
  );

  return (
    <div
      ref={setRef}
      className={cn("relative touch-pan-y overflow-hidden select-none", className)}
      style={{ "--pos": "50%" } as CSSProperties}
    >
      <div className="swarm-hide absolute inset-0">{before}</div>
      <div className="absolute inset-0 [clip-path:inset(0_0_0_var(--pos))]">{after}</div>
      <span className={cn(TAG, "left-2")}>{labelBefore}</span>
      <span className={cn(TAG, "right-2")}>{labelAfter}</span>
      <input
        ref={rangeRef}
        className="peer absolute inset-0 z-4 size-full cursor-ew-resize opacity-0"
        type="range"
        min={0}
        max={100}
        defaultValue={50}
        aria-label={ariaLabel}
        onInput={(e) => {
          cancelAnimationFrame(rafRef.current);
          setPos(Number(e.currentTarget.value));
        }}
      />
      <span className="swarm-hide pointer-events-none absolute inset-y-0 left-(--pos) z-3 -ml-px w-0.5 bg-accent-ink shadow-[0_0_16px_2px_var(--accent-glow)] before:absolute before:inset-y-0 before:-left-6 before:w-12 before:bg-[radial-gradient(closest-side,var(--accent-glow),transparent)] before:opacity-60 peer-focus-visible:*:outline-2 peer-focus-visible:*:outline-offset-3 peer-focus-visible:*:outline-focus-ring">
        <span className="absolute top-1/2 left-1/2 grid size-8 -translate-1/2 place-items-center rounded-full bg-accent text-on-accent shadow-halo">
          <IconLeftRight className="size-4" />
        </span>
      </span>
    </div>
  );
}
