import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Figma Crew Builder",
  description: "CrewAI scaffold for turning Figma designs into frontend builds with live background progress.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

