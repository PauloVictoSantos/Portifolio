import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

type IconProps = SVGProps<SVGSVGElement>;

function base({ className, ...rest }: IconProps, extra?: string) {
  return {
    viewBox: "0 0 24 24",
    "aria-hidden": true as const,
    ...rest,
    className: cn(
      "size-4.5 flex-none fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]",
      extra,
      className,
    ),
  };
}

export const IconArrow = (p: IconProps) => (
  <svg {...base(p, "transition-transform duration-(--dur-base) ease-out group-hover/btn:translate-x-[3px]")}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const IconDown = (p: IconProps) => (
  <svg {...base(p, "transition-transform duration-(--dur-base) ease-out group-hover/btn:translate-y-[2px]")}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
);
export const IconSun = (p: IconProps) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
);
export const IconMoon = (p: IconProps) => (
  <svg {...base(p)}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>
);
export const IconPlane = (p: IconProps) => (
  <svg {...base(p)}><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" /></svg>
);
export const IconCheck = (p: IconProps) => (
  <svg {...base(p)}><path d="M5 12.5l4.5 4.5L19 7" /></svg>
);
export const IconMascot = ({ off, ...p }: IconProps & { off?: boolean }) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="M3.5 10C8 10 12 8 14 4.5 15 7.5 17 9.5 20.5 10M9 13.5v.01M15 13.5v.01M9.5 16.5q2.5 1.5 5 0" />{off ? <path d="M3 3l18 18" /> : null}</svg>
);
export const IconMenu = (p: IconProps) => (
  <svg {...base(p)}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);
export const IconExt = (p: IconProps) => (
  <svg {...base(p)}><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
);
export const IconLeftRight = (p: IconProps) => (
  <svg {...base(p)}><path d="M9 6l-6 6 6 6M15 6l6 6-6 6" /></svg>
);
export const IconCode = (p: IconProps) => (
  <svg {...base(p)}><path d="M16 18l6-6-6-6M8 6l-6 6 6 6" /></svg>
);
