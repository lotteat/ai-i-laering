import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI i læring",
  description:
    "Før- og eftermåling til en workshop om AI, kreativitet og kritisk tænkning.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="da">
      <body>{children}</body>
    </html>
  );
}
