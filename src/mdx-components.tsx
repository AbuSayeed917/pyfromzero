import type { MDXComponents } from "mdx/types";
import { ProjectFile } from "@/components/codebase/ProjectFile";
import { ProjectTree } from "@/components/codebase/ProjectTree";
import { LanguageLadder } from "@/components/diagrams/LanguageLadder";

const components: MDXComponents = {
  LanguageLadder,
  ProjectFile,
  ProjectTree,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
