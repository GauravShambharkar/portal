import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Portal — Live Browser Previews for Figma",
  description:
    "Select any frame or section in Figma Desktop, launch Portal, and inspect real typography, flex layout, gradients, and SVGs at a private URL.",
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
