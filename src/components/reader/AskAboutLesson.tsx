import { buildAiPrompt, buildAiUrl, type AiPromptInput } from "./askAi";

type AskAboutLessonProps = { lesson: Omit<AiPromptInput, "selection"> };

export function AskAboutLesson({ lesson }: AskAboutLessonProps) {
  const prompt = buildAiPrompt({ ...lesson, selection: null });
  return (
    <section aria-labelledby="ask-ai" className="ask-ai">
      <h2 id="ask-ai">Ask AI about this lesson</h2>
      <p>
        Opens your own AI assistant in a new tab with this lesson as the question. Tip: select any passage to ask about
        just that part.
      </p>
      <div className="ask-ai-links">
        <a href={buildAiUrl("claude", prompt)} target="_blank" rel="noopener noreferrer">
          Claude
        </a>
        <a href={buildAiUrl("chatgpt", prompt)} target="_blank" rel="noopener noreferrer">
          ChatGPT
        </a>
      </div>
    </section>
  );
}
