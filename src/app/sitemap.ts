import type { MetadataRoute } from "next";
import { getBook, getPublishedLessons } from "@/content/book";
import { SITE_URL } from "@/siteConfig";

export const dynamic = "force-static";


export default function sitemap(): MetadataRoute.Sitemap {
  const lessonUrls = getPublishedLessons(getBook()).map((lesson) => ({ url: `${SITE_URL}/part-${lesson.part}/${lesson.slug}/` }));
  return [{ url: `${SITE_URL}/` }, { url: `${SITE_URL}/contents/` }, { url: `${SITE_URL}/glossary/` }, ...lessonUrls];
}
