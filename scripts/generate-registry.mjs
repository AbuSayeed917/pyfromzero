import fs from "node:fs";
import path from "node:path";

const GENERATED_DIR = path.resolve("src/content/generated");
fs.mkdirSync(GENERATED_DIR, { recursive: true });
fs.writeFileSync(
  path.join(GENERATED_DIR, "registry.ts"),
  `import type { ComponentType } from "react";\n\nexport const noticeRegistry: Record<string, () => Promise<{ default: ComponentType }>> = {};\n`,
);
