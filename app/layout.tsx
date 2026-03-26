import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "MOVR Naprapat",
  description:
    "Beskriv dina besvär i ett strukturerat formulär och få manuell återkoppling från MOVR Naprapat.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="sv">
      <body className="bg-background text-foreground antialiased">{children}</body>
    </html>
  );
}
