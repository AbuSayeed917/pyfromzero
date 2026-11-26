import { describe, expect, it } from "vitest";
import { buildAiPrompt, buildAiUrl, MAX_SELECTION_LENGTH } from "./askAi";

const LESSON = { part: 1, number: 8, title: "Printing a string literal", url: "https://abusayeed917.github.io/pyfromzero/part-1/printing-a-string-literal" };

describe("buildAiPrompt", () => {
  it("names the lesson and quotes the selected passage", () => {
    const prompt = buildAiPrompt({ ...LESSON, selection: "The quotation marks are delimiters." });

    expect(prompt).toBe(
      [
        `I'm reading the free Python book pyfromzero: Part 1, Lesson 8 "Printing a string literal" (${LESSON.url}).`,
        "About this passage:",
        "> The quotation marks are delimiters.",
        "Explain it in more detail for a beginner, using correct programming terms.",
      ].join("\n"),
    );
  });

  it("quotes every line of a multi-line selection", () => {
    const prompt = buildAiPrompt({ ...LESSON, selection: "line one\nline two" });

    expect(prompt).toContain("> line one\n> line two");
  });

  it("asks about the whole lesson when nothing is selected", () => {
    const prompt = buildAiPrompt({ ...LESSON, selection: null });

    expect(prompt).toContain("About this lesson:");
    expect(prompt).not.toContain("> ");
  });

  it("truncates a long selection", () => {
    const prompt = buildAiPrompt({ ...LESSON, selection: "a".repeat(2000) });

    expect(prompt).toContain(`> ${"a".repeat(MAX_SELECTION_LENGTH)}…`);
    expect(prompt).not.toContain("a".repeat(MAX_SELECTION_LENGTH + 1));
  });
});

describe("buildAiUrl", () => {
  it("encodes the prompt for Claude", () => {
    expect(buildAiUrl("claude", "a b&c")).toBe("https://claude.ai/new?q=a%20b%26c");
  });

  it("encodes the prompt for ChatGPT", () => {
    expect(buildAiUrl("chatgpt", "a b&c")).toBe("https://chatgpt.com/?q=a%20b%26c");
  });
});
