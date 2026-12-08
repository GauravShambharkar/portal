import type { Metadata } from "next";
import "./globals.css";
import { Agentation } from "agentation";

export const metadata: Metadata = {
  title: "Portal — Live Browser Previews for Figma",
  description:
    "Select any frame or section in Figma Desktop, launch Portal, and inspect real typography, flex layout, gradients, and SVGs at a private URL.",
  icons: {
    icon: "/logo.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
        <div className="z-999">
          {process.env.NODE_ENV === "development" && <Agentation />}
        </div>
      </body>
    </html>
  );
}
