import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBook, getPublishedLessons } from "@/content/book";
import { noticeRegistry } from "@/content/generated/registry";
import { getLessonNeighbours } from "@/content/loadBook";
import type { Book, Lesson } from "@/content/types";
import { Breadcrumb } from "@/components/lesson/Breadcrumb";
import { CodeWithNotes } from "@/components/lesson/CodeWithNotes";
import { highlightPython } from "@/components/lesson/highlight";
import { ArrowKeyNavigation } from "@/components/lesson/ArrowKeyNavigation";
import { GoDeeper } from "@/components/lesson/GoDeeper";
import { LessonPager, lessonHref } from "@/components/lesson/LessonPager";
import { RecordVisit } from "@/components/RecordVisit";
import { Flipbook } from "@/book/Flipbook";
import { AskAboutLesson } from "@/components/reader/AskAboutLesson";
import { AskAiLinks } from "@/components/reader/AskAiLinks";
import { BookmarkToggle } from "@/components/reader/BookmarkToggle";
import { EditableBlock } from "@/components/reader/EditableBlock";
import { LessonEditProvider } from "@/components/reader/LessonEditContext";
import { LessonReaderTools } from "@/components/reader/LessonReaderTools";
import { SITE_URL } from "@/siteConfig";
import { OutputBlock } from "@/components/lesson/OutputBlock";
import { TermsList } from "@/components/lesson/TermsList";
import { TranscriptBlock } from "@/components/lesson/TranscriptBlock";

type LessonPageProps = { params: Promise<{ partSegment: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getBook().lessons.map((lesson) => ({ partSegment: `part-${lesson.part}`, slug: lesson.slug }));
}

function findLesson(book: Book, partSegment: string, slug: string): Lesson | null {
  return book.lessons.find((lesson) => `part-${lesson.part}` === partSegment && lesson.slug === slug) ?? null;
}

export async function generateMetadata({ params }: LessonPageProps): Promise<Metadata> {
  const { partSegment, slug } = await params;
  const lesson = findLesson(getBook(), partSegment, slug);
  if (!lesson) return {};
  return {
    title: `${lesson.title} · Part ${lesson.part} · pyfromzero`,
    description: lesson.intro ?? undefined,
    robots: lesson.isFixture ? { index: false, follow: false } : undefined,
  };
}

function neighbourLesson(book: Book, lesson: Lesson) {
  const neighbourSection = book.parts
    .find((candidate) => candidate.number === lesson.part)
    ?.sections.find((candidate) => candidate.id === lesson.sectionId);
  return {
    href: lessonHref(lesson),
    title: lesson.title,
    runningHeadRight: `Part ${lesson.part} · ${neighbourSection?.title ?? ""}`,
  };
}

function findNeighbours(book: Book, lesson: Lesson) {
  if (lesson.isFixture) return { previous: null, next: null };
  return getLessonNeighbours({ ...book, lessons: getPublishedLessons(book) }, lesson.id);
}

async function LessonCode({ lesson }: { lesson: Lesson }) {
  if (lesson.example === null) return null;
  const exampleHtml = await highlightPython(lesson.example);
  const extraFiles = await Promise.all(
    lesson.files.map(async (file) => ({ name: file.name, html: await highlightPython(file.source) })),
  );
  return (
    <section aria-labelledby="the-code" className="lesson-block" data-flow-container>
      <h2 id="the-code">The code</h2>
      <CodeWithNotes html={exampleHtml} notes={lesson.notes} fileName="example.py" />
      {extraFiles.map((file) => (
        <CodeWithNotes key={file.name} html={file.html} notes={[]} fileName={file.name} />
      ))}
    </section>
  );
}

function LessonOutput({ lesson }: { lesson: Lesson }) {
  if (lesson.output === null) return null;
  return (
    <section aria-labelledby="output" className="lesson-block" data-flow-container>
      <h2 id="output">Output</h2>
      {lesson.isNondeterministic && <p className="callout">Your output order may differ.</p>}
      {lesson.stdin !== null && <OutputBlock label="Input given" text={lesson.stdin} />}
      <OutputBlock label="Output" text={lesson.output} />
      {lesson.stderr !== null && <OutputBlock label="Error output" text={lesson.stderr} />}
    </section>
  );
}

export default async function LessonPage({ params }: LessonPageProps) {
  const { partSegment, slug } = await params;
  const book = getBook();
  const lesson = findLesson(book, partSegment, slug);
  if (!lesson) notFound();

  const part = book.parts.find((candidate) => candidate.number === lesson.part);
  const section = part?.sections.find((candidate) => candidate.id === lesson.sectionId);
  if (!part || !section) throw new Error(`${lesson.id}: part or section missing from book.json`);

  const { default: Notice } = await noticeRegistry[lesson.id]();
  const { previous, next } = findNeighbours(book, lesson);
  const aiLessonInfo = {
    part: lesson.part,
    number: lesson.number,
    title: lesson.title,
    url: `${SITE_URL}/part-${lesson.part}/${lesson.slug}`,
  };
  const shouldShowNoticeHeading = lesson.kind !== "essay" && lesson.headings.length === 0;

  return (
    <Flipbook
      lessonId={lesson.id}
      isRecordingReading={!lesson.isFixture}
      barTools={
        <>
          {!lesson.isFixture && <BookmarkToggle lessonId={lesson.id} />}
          <AskAiLinks lesson={aiLessonInfo} />
        </>
      }
      lessonNumber={lesson.number}
      title={lesson.title}
      runningHeadRight={`Part ${part.number} · ${section.title}`}
      previous={previous ? neighbourLesson(book, previous) : null}
      next={next ? neighbourLesson(book, next) : null}
    >
    <article className="lesson lesson-root" data-flow-container>
      <LessonEditProvider lessonId={lesson.id} articleSelector="article.lesson">
      {!lesson.isFixture && <RecordVisit lessonId={lesson.id} />}
      <header className="lesson-header">
        <Breadcrumb partNumber={part.number} partTitle={part.title} sectionTitle={section.title} />
        <h1>
          Part {lesson.part} · Lesson {lesson.number}: {lesson.title}
        </h1>
        {lesson.intro && (
          <EditableBlock blockId="intro">
            <p className="lesson-intro">{lesson.intro}</p>
          </EditableBlock>
        )}
        {!lesson.isFixture && <BookmarkToggle lessonId={lesson.id} />}
      </header>
      <TermsList terms={lesson.terms} />
      <LessonCode lesson={lesson} />
      {lesson.session !== null && (
        <section aria-labelledby="the-session" className="lesson-block" data-flow-container>
          <h2 id="the-session">The session</h2>
          <TranscriptBlock session={lesson.session} />
        </section>
      )}
      <LessonOutput lesson={lesson} />
      <section aria-labelledby="notice" className="lesson-block prose" data-flow-container>
        {shouldShowNoticeHeading && <h2 id="notice">What to notice</h2>}
        <EditableBlock blockId="notice" isEditable={!lesson.hasLiveComponents} isFlowContainer>
          <Notice />
        </EditableBlock>
      </section>
      <GoDeeper links={lesson.links} />
      <AskAboutLesson lesson={aiLessonInfo} />
      <LessonReaderTools lessonId={lesson.id} lesson={aiLessonInfo} />
      <LessonPager previous={previous} next={next} />
      <ArrowKeyNavigation
        previousHref={previous ? lessonHref(previous) : null}
        nextHref={next ? lessonHref(next) : null}
      />
      </LessonEditProvider>
    </article>
    </Flipbook>
  );
}
