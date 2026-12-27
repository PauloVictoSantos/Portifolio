import type { Project } from "@/content/projects";
import { useLang } from "@/lib/i18n";
import { IconCode, IconExt } from "@/components/ui/icons";
import { btn } from "@/components/ui/styles";

export function ProjectLinks({ project }: { project: Project }) {
  const { lang } = useLang();
  return project.links.map((l) => (
    <a
      key={l.href}
      className={btn("secondary", "sm")}
      href={l.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${l.label[lang]}: ${project.name}`}
    >
      {l.kind === "code" ? <IconCode /> : null} {l.label[lang]} {l.kind === "demo" ? <IconExt /> : null}
    </a>
  ));
}
