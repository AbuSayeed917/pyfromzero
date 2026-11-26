import { getBook } from "@/content/book";
import { buildSearchIndex } from "@/search/buildIndex";

export const dynamic = "force-static";

export function GET() {
  return Response.json(buildSearchIndex(getBook()));
}
