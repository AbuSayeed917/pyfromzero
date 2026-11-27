type OutputBlockProps = {
  text: string;
  label: "Output" | "Error output" | "Input given";
};

function splitLines(text: string): string[] {
  const withoutFinalNewline = text.endsWith("\n") ? text.slice(0, -1) : text;
  return withoutFinalNewline.split("\n");
}

export function OutputBlock({ text, label }: OutputBlockProps) {
  return (
    <figure className="output-block">
      <figcaption>{label}</figcaption>
      <pre data-testid={label === "Output" ? "output-block" : undefined}>
        {splitLines(text).map((line, index) => (
          <span key={index} className="out-line">
            {line}
            {"\n"}
          </span>
        ))}
      </pre>
    </figure>
  );
}
