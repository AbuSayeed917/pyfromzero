import Link from "next/link";

type BreadcrumbProps = { partNumber: number; partTitle: string; sectionTitle: string };

export function Breadcrumb({ partNumber, partTitle, sectionTitle }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className="breadcrumb">
      <ol>
        <li>
          <Link href="/contents">Contents</Link>
        </li>
        <li>
          Part {partNumber}: {partTitle}
        </li>
        <li aria-current="location">{sectionTitle}</li>
      </ol>
    </nav>
  );
}
