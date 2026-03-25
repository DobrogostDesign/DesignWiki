import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Чеклист дизайнера",
  description: "Чек-лист для самопроверки макетов в Figma",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-background">{children}</body>
    </html>
  );
}
