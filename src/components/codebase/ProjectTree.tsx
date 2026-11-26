import path from "node:path";
import { drawTree, resolveProjectPath } from "./projectFiles";

type ProjectTreeProps = { root: string };

export function ProjectTree({ root }: ProjectTreeProps) {
  const folder = resolveProjectPath(root);
  const lines = [`${path.basename(folder)}/`, ...drawTree(folder)];
  return (
    <figure className="project-tree" aria-labelledby="project-tree-caption">
      <figcaption id="project-tree-caption">The project&apos;s folder tree</figcaption>
      <pre>{lines.join("\n")}</pre>
    </figure>
  );
}
