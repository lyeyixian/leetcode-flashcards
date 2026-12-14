import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppProvider } from "@/components/AppProvider";
import { BottomNav } from "@/components/BottomNav";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "LeetCode flashcards", template: "%s · Flashcards" },
  description: "Practise LeetCode patterns on the commute.",
  appleWebApp: { capable: true, title: "Flashcards", statusBarStyle: "black-translucent" },
  icons: { apple: "/apple-touch-icon.png", icon: "/icon-192.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0d1117",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        <main>
          <AppProvider>{children}</AppProvider>
        </main>
        <BottomNav />
      </body>
    </html>
  );
}
