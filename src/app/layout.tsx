import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Interactive Wall Calendar",
  description:
    "A responsive wall calendar inspired by a printed hanging calendar, with live Unsplash imagery, range selection, and integrated notes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
