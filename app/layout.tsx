// Member 4: the app shell. Header (name, language, tabs) on top, each screen below.
import type { Metadata, Viewport } from "next";
import AuthGate from "@/components/auth/AuthGate";
import SyncAgent from "@/components/sync/SyncAgent";
import AppHeader from "@/components/ui/AppHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lettuce Eat",
  description: "Plan healthy meals from what's already in your kitchen.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fdf6ea" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SyncAgent />
        <AppHeader />
        <AuthGate>{children}</AuthGate>
      </body>
    </html>
  );
}
