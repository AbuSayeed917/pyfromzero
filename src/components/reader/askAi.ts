export const MAX_SELECTION_LENGTH = 1500;

export type AiService = "claude" | "chatgpt";

export type AiPromptInput = {
  part: number;
  number: number;
  title: string;
  url: string;
  selection: string | null;
};

const AI_BASE_URLS: Record<AiService, string> = {
  claude: "https://claude.ai/new?q=",
  chatgpt: "https://chatgpt.com/?q=",
};

function quote(text: string): string {
  const isTooLong = text.length > MAX_SELECTION_LENGTH;
  const trimmed = isTooLong ? `${text.slice(0, MAX_SELECTION_LENGTH)}…` : text;
  return trimmed
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
}

export function buildAiPrompt({ part, number, title, url, selection }: AiPromptInput): string {
  const intro = `I'm reading the free Python book pyfromzero: Part ${part}, Lesson ${number} "${title}" (${url}).`;
  const subject = selection === null ? ["About this lesson:"] : ["About this passage:", quote(selection)];
  return [intro, ...subject, "Explain it in more detail for a beginner, using correct programming terms."].join("\n");
}

export function buildAiUrl(service: AiService, prompt: string): string {
  return `${AI_BASE_URLS[service]}${encodeURIComponent(prompt)}`;
}
