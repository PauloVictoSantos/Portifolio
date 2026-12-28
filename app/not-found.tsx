import type { Metadata } from "next";
import { NotFoundMessage } from "@/components/sections/not-found-message";
import { SITE } from "@/content/site";

export const metadata: Metadata = {
  title: `Página não encontrada | ${SITE.author}`,
};

export default function NotFound() {
  return <NotFoundMessage />;
}
