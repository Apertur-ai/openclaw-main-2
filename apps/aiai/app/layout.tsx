import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AiAi – Ai Agent Instance",
  description: "Run OpenClaw in the cloud or on your computer",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
