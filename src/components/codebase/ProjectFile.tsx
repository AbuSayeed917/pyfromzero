import fs from "node:fs";
import { useId } from "react";
import { highlightCode } from "@/components/lesson/highlight";
import { languageFor, resolveProjectPath } from "./projectFiles";

type ProjectFileProps = { root: string; file: string };

async function HighlightedFile({ source, file }: { source: string; file: string }) {
  if (source.trim() === "") return <p className="muted">(This file is empty.)</p>;
  const html = await highlightCode(source, languageFor(file));
  // Shiki escapes the source, so this HTML is safe to inject.
  return <div className="code-pane" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function ProjectFile({ root, file }: ProjectFileProps) {
  const captionId = useId();
  const source = fs.readFileSync(resolveProjectPath(root, file), "utf8");
  return (
    <figure className="project-file" aria-labelledby={captionId}>
      <figcaption id={captionId} className="code-file-name">
        {file}
      </figcaption>
      <HighlightedFile source={source} file={file} />
    </figure>
  );
}
