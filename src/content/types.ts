export type LessonKind = "example" | "transcript" | "essay";

export type Term = { term: string; definition: string };

export type LineNote = { from: number; to: number; text: string };

export type LessonLink = { title: string; url: string; kind: "docs" | "reading" };

export type SourceFile = { name: string; source: string };

export type Lesson = {
  id: string;
  part: number;
  number: number;
  slug: string;
  title: string;
  sectionId: string;
  kind: LessonKind;
  isNondeterministic: boolean;
  isFixture: boolean;
  intro: string | null;
  terms: readonly Term[];
  example: string | null;
  files: readonly SourceFile[];
  stdin: string | null;
  output: string | null;
  stderr: string | null;
  session: string | null;
  notes: readonly LineNote[];
  headings: readonly string[];
  hasLiveComponents: boolean;
  links: readonly LessonLink[];
};

export type Section = { id: string; title: string; lessons: readonly Lesson[] };

export type Part = { number: number; title: string; sections: readonly Section[] };

export type Book = { parts: readonly Part[]; lessons: readonly Lesson[] };

export type GlossaryEntry = Term & { lessonId: string; lessonTitle: string };
