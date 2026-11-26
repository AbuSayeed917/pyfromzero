import type { MDXComponents } from "mdx/types";
import { LanguageLadder } from "@/components/diagrams/LanguageLadder";

const components: MDXComponents = {
  LanguageLadder,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
