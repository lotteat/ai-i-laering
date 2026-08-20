import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI and learning",
  description:
    "A before-and-after survey for a workshop on AI, creativity and critical thinking.",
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
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
