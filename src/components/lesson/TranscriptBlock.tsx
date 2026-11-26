const TYPED_PREFIXES = ["(.venv) $ ", "$ ", ">>> ", "... "];

type TranscriptBlockProps = { session: string };

function splitTypedLine(line: string): { prompt: string; typed: string } | null {
  const prefix = TYPED_PREFIXES.find((candidate) => line.startsWith(candidate));
  return prefix ? { prompt: prefix, typed: line.slice(prefix.length) } : null;
}

export function TranscriptBlock({ session }: TranscriptBlockProps) {
  const lines = session.replace(/\n+$/, "").split("\n");
  return (
    <figure className="transcript-block">
      <figcaption>Terminal session</figcaption>
      <pre>
        {lines.map((line, index) => {
          const typedLine = splitTypedLine(line);
          return (
            <span key={index} className="transcript-line">
              {typedLine ? (
                <>
                  <span className="transcript-prompt">{typedLine.prompt}</span>
                  <span className="transcript-typed">{typedLine.typed}</span>
                </>
              ) : (
                line
              )}
              {"\n"}
            </span>
          );
        })}
      </pre>
    </figure>
  );
}
