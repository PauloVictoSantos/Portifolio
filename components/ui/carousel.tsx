"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { ProjectImage } from "@/content/projects";
import { useLang } from "@/lib/i18n";
import { IconArrow } from "@/components/ui/icons";
import { ThemedImage } from "@/components/ui/themed-image";
import { cn } from "@/lib/utils";

interface CarouselProps {
  images: ProjectImage[];
  label: string;
  sizes: string;
  /** Tamanho da área das telas. */
  className?: string;
  style?: CSSProperties;
  /** "cover" preenche a área com as telas deitadas; "contain" mostra tudo sem cortar. */
  fit?: "cover" | "contain";
  start?: number;
  /** Miniaturas de todas as telas e legenda da atual. */
  detailed?: boolean;
  onOpen?: (index: number) => void;
}

const ARROW =
  "absolute top-1/2 z-1 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-border-strong bg-bg text-ink transition-colors duration-(--dur-fast) ease-standard hover:border-ink hover:bg-ink hover:text-bg";

/** Carrossel com rolagem nativa: arrasta no toque, setas e miniaturas no resto. */
export function Carousel({
  images,
  label,
  sizes,
  className,
  style,
  fit = "contain",
  start = 0,
  detailed = false,
  onOpen,
}: CarouselProps) {
  const { t, lang } = useLang();
  const trackRef = useRef<HTMLUListElement>(null);
  const indexRef = useRef(start);
  const [index, setIndex] = useState(start);

  // mantém a tela atual ao abrir (dentro do dialog a largura começa em 0) e ao redimensionar
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const ro = new ResizeObserver(() =>
      track.scrollTo({ left: indexRef.current * track.clientWidth, behavior: "instant" }),
    );
    ro.observe(track);
    return () => ro.disconnect();
  }, []);

  const go = (next: number) => {
    const track = trackRef.current;
    if (track) track.scrollTo({ left: ((next + images.length) % images.length) * track.clientWidth });
  };
  const onScroll = () => {
    const track = trackRef.current;
    if (!track?.clientWidth) return;
    const next = Math.round(track.scrollLeft / track.clientWidth);
    if (next === indexRef.current) return;
    indexRef.current = next;
    setIndex(next);
  };

  return (
    <div role="group" aria-label={label}>
      <div className={cn("relative overflow-hidden rounded-lg bg-surface-2 max-md:rounded-md", className)} style={style}>
        <ul
          ref={trackRef}
          onScroll={onScroll}
          className="no-scrollbar flex size-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain motion-safe:scroll-smooth"
        >
          {images.map((image, i) => {
            const picture = (
              <ThemedImage
                image={image}
                lang={lang}
                sizes={sizes}
                className={cn(
                  "size-full",
                  fit === "cover" && image.w > image.h * 1.2 ? "object-cover object-top-left" : "object-contain",
                )}
              />
            );
            return (
              <li key={image.src} className="size-full shrink-0 snap-center" aria-hidden={i !== index || undefined}>
                {onOpen ? (
                  <button
                    type="button"
                    className="block size-full cursor-zoom-in focus-visible:-outline-offset-4"
                    tabIndex={i === index ? 0 : -1}
                    aria-label={`${t("proj.open")}: ${image.alt[lang]}`}
                    onClick={() => onOpen(i)}
                  >
                    {picture}
                  </button>
                ) : (
                  picture
                )}
              </li>
            );
          })}
        </ul>
        {images.length > 1 ? (
          <>
            <button type="button" className={cn(ARROW, "left-3")} aria-label={t("proj.prev")} onClick={() => go(index - 1)}>
              <IconArrow className="rotate-180" />
            </button>
            <button type="button" className={cn(ARROW, "right-3")} aria-label={t("proj.next")} onClick={() => go(index + 1)}>
              <IconArrow />
            </button>
            <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-bg px-3 py-1 text-xs font-bold text-ink tabular-nums">
              {index + 1} / {images.length}
            </span>
          </>
        ) : null}
      </div>
      {detailed ? (
        <>
          <p className="mt-3 text-sm text-ink-muted" aria-live="polite">
            {images[index].alt[lang]}
          </p>
          <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2">
            {images.map((image, i) => (
              <li key={image.src}>
                <button
                  type="button"
                  className="block aspect-16/10 w-full cursor-pointer overflow-hidden rounded-md border-2 border-border hover:border-ink-muted aria-current:border-accent-ink"
                  aria-current={i === index || undefined}
                  aria-label={image.alt[lang]}
                  onClick={() => go(i)}
                >
                  <ThemedImage image={image} lang={lang} sizes="160px" className="size-full object-cover object-top" />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
