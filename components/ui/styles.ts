import { cn } from "@/lib/utils";

/** Conjuntos de classes Tailwind repetidos em mais de um componente. */

export const container = "mx-auto w-full max-w-344 px-12 max-md:px-4";
export const section = "py-32 max-md:py-24";
export const grid12 = "grid grid-cols-12 gap-x-6";

export const label = "text-xs font-bold tracking-[.12em] uppercase";
export const eyebrow = cn(
  label,
  "col-span-full flex items-center gap-3 text-accent-ink",
  "before:h-px before:w-8 before:bg-current",
);
/** `sec-title` é também um ponto de apoio do mascote. */
export const secTitle =
  "sec-title col-[1/8] text-[clamp(44px,6vw,72px)]/[.95] font-black tracking-[-.04em] uppercase max-lg:col-span-full max-md:text-[44px]";
export const secDesc =
  "col-[8/13] text-lg/7 text-ink-muted max-lg:col-span-full max-md:text-base/6";
export const secHead = cn(grid12, "mb-16 items-end gap-y-4 max-md:mb-10");

export const projectTitle = "text-[40px]/[1.05] font-bold tracking-[-.02em]";
export const chips = "flex flex-wrap gap-2";
export const chip =
  "inline-flex h-6.5 items-center rounded-full bg-accent-subtle px-3 text-xs/none font-bold text-accent-ink";

const BTN =
  // `pf-btn` é um ponto de apoio do mascote
  "pf-btn group/btn inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-transparent leading-none font-bold tracking-[.08em] whitespace-nowrap text-ink uppercase " +
  "transition-[background-color,color,border-color,box-shadow,scale] duration-(--dur-fast) ease-standard active:scale-97 " +
  "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none";

const BTN_VARIANT = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover hover:shadow-halo active:bg-accent-pressed",
  secondary: "border-border-strong hover:border-ink hover:bg-surface-2",
  ghost: "text-ink-muted hover:bg-surface-2 hover:text-ink",
} as const;

const BTN_SIZE = {
  md: "h-11 px-5 text-[13px]/none",
  sm: "h-9 px-4 text-xs/none",
  icon: "size-11 text-[13px]/none",
} as const;

export function btn(
  variant: keyof typeof BTN_VARIANT,
  size: keyof typeof BTN_SIZE = "md",
  className?: string,
): string {
  return cn(BTN, BTN_VARIANT[variant], BTN_SIZE[size], className);
}
