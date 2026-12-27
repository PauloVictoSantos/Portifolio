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
import { gsap, EASES } from "@/lib/gsap";
import { IconLeftRight } from "@/components/ui/icons";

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
  const proxy = useRef({ pos: 50 });

  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      localRef.current = node;
      if (rootRef) rootRef.current = node;
    },
    [rootRef],
  );

  const setPos = useCallback((value: number) => {
    const v = Math.max(0, Math.min(100, value));
    proxy.current.pos = v;
    localRef.current?.style.setProperty("--pos", `${v}%`);
    if (rangeRef.current) rangeRef.current.value = String(v);
  }, []);

  useEffect(() => {
    const target = proxy.current;
    return () => gsap.killTweensOf(target);
  }, []);

  useImperativeHandle(
    apiRef,
    () => ({
      setPos,
      tweenTo: (value: number, duration = 0.9) => {
        const target = proxy.current;
        gsap.killTweensOf(target);
        gsap.to(target, {
          pos: value,
          duration,
          ease: EASES.out,
          onUpdate: () => setPos(target.pos),
        });
      },
    }),
    [setPos],
  );

  return (
    <div
      ref={setRef}
      className={`pf-compare${className ? ` ${className}` : ""}`}
      style={{ "--pos": "50%" } as CSSProperties}
    >
      <div className="pf-compare__layer swarm-hide">{before}</div>
      <div className="pf-compare__layer pf-compare__after">{after}</div>
      <span className="pf-compare__tag pf-compare__tag--l swarm-hide">{labelBefore}</span>
      <span className="pf-compare__tag pf-compare__tag--r swarm-hide">{labelAfter}</span>
      <input
        ref={rangeRef}
        className="pf-compare__range"
        type="range"
        min={0}
        max={100}
        defaultValue={50}
        aria-label={ariaLabel}
        onInput={(e) => setPos(Number(e.currentTarget.value))}
      />
      <span className="pf-compare__handle swarm-hide">
        <span className="pf-compare__knob">
          <IconLeftRight />
        </span>
      </span>
    </div>
  );
}
