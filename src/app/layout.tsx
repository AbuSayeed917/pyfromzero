import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "pyfromzero — read and understand any Python code",
  description: "A free book that teaches you to read Python code, one idea at a time, in every setting.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
