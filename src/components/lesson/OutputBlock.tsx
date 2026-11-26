type OutputBlockProps = {
  text: string;
  label: "Output" | "Error output" | "Input given";
};

export function OutputBlock({ text, label }: OutputBlockProps) {
  return (
    <figure className="output-block">
      <figcaption>{label}</figcaption>
      <pre data-testid={label === "Output" ? "output-block" : undefined}>{text}</pre>
    </figure>
  );
}
