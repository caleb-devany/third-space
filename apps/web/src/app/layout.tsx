import type { Metadata, Viewport } from "next";
// Google Material Symbols (Outlined) icon font, bundled locally (no request to Google).
import "material-symbols/outlined.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Third Space: what's on around Boston",
  description: "Live music, movies, plays, stand-up and social events within 50 miles of Boston, on one calendar.",
};

export const viewport: Viewport = {
  themeColor: "#0a1128",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
