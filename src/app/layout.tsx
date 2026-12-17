import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import { PinGate } from "@/components/PinGate";
import { KITCHEN_NAME } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase";

export const metadata: Metadata = {
  title: `${KITCHEN_NAME} — Recipes`,
  description:
    "Shared household recipe book, smart grocery list, favorite stats, and dinner randomizer.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: KITCHEN_NAME,
  },
  icons: {
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#D95D39",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-cream text-stone-900 min-h-screen">
        <PinGate>
          {!isSupabaseConfigured && (
            <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs px-4 py-2 text-center safe-top">
              <strong>Demo Mode:</strong> Add{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in
              Vercel to sync across iPhones.
            </div>
          )}
          <main className="max-w-lg mx-auto px-4 pt-4 pb-24 min-h-screen">
            {children}
          </main>
          <BottomNav />
        </PinGate>
      </body>
    </html>
  );
}
