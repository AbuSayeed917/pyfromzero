import { buildAiPrompt, buildAiUrl, type AiPromptInput } from "./askAi";

type AskAiLinksProps = { lesson: Omit<AiPromptInput, "selection"> };

export function AskAiLinks({ lesson }: AskAiLinksProps) {
  const prompt = buildAiPrompt({ ...lesson, selection: null });
  return (
    <span className="ask-ai-inline">
      Ask AI:{" "}
      <a href={buildAiUrl("claude", prompt)} target="_blank" rel="noopener noreferrer">
        Claude
      </a>{" "}
      ·{" "}
      <a href={buildAiUrl("chatgpt", prompt)} target="_blank" rel="noopener noreferrer">
        ChatGPT
      </a>
    </span>
  );
}
