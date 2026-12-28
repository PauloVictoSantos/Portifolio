import Image from "next/image";
import type { ProjectImage } from "@/content/projects";
import type { Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Captura de projeto; com versão escura, o CSS mostra só a do tema atual (a oculta não é baixada). */
export function ThemedImage({
  image,
  lang,
  sizes,
  className,
}: {
  image: ProjectImage;
  lang: Lang;
  sizes: string;
  className?: string;
}) {
  const common = { alt: image.alt[lang], width: image.w, height: image.h, sizes, quality: 90, loading: "lazy" as const };
  if (!image.dark) return <Image {...common} alt={common.alt} src={image.src} className={className} />;
  return (
    <>
      <Image {...common} alt={common.alt} src={image.src} className={cn(className, "dark:hidden")} />
      <Image {...common} alt={common.alt} src={image.dark} className={cn(className, "hidden dark:block")} />
    </>
  );
}
