import type { MetadataRoute } from "next";
import { getBook, getPublishedLessons } from "@/content/book";

export const dynamic = "force-static";

const SITE_URL = "https://abusayeed917.github.io/pyfromzero";

export default function sitemap(): MetadataRoute.Sitemap {
  const lessonUrls = getPublishedLessons(getBook()).map((lesson) => ({ url: `${SITE_URL}/part-${lesson.part}/${lesson.slug}` }));
  return [{ url: `${SITE_URL}/` }, { url: `${SITE_URL}/contents` }, { url: `${SITE_URL}/glossary` }, ...lessonUrls];
}
