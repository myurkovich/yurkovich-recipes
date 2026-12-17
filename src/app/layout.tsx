import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import Link from "next/link";
import { PinGate } from "@/components/PinGate";
import { KITCHEN_NAME } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase";

export const metadata: Metadata = {
  title: `${KITCHEN_NAME} — by YurkWorks`,
  description:
    "Shared household recipe book, smart grocery list, favorite stats, and meal picker by YurkWorks.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: KITCHEN_NAME,
  },
  icons: {
    icon: "/simmer-icon.png",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#FAF8F5",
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
          <main className="max-w-lg mx-auto px-4 pt-3 pb-28 min-h-screen flex flex-col">
            <div className="flex justify-center pb-3">
              <Link href="/" aria-label="Simmer Home" className="inline-block active:scale-95 transition">
                <img
                  src="/simmer-icon.png"
                  alt="Simmer"
                  className="w-20 h-20 object-contain"
                />
              </Link>
            </div>
            <div className="flex-1">{children}</div>
            <footer className="mt-10 pt-4 border-t border-stone-200/70 flex items-center justify-center gap-1.5 text-[11px] text-stone-400">
              <span>Built by</span>
              <img
                src="/yurkworks-icon.png"
                alt="YurkWorks"
                className="w-3.5 h-3.5 object-contain"
              />
              <span className="font-semibold text-[#0F2547]">YurkWorks</span>
            </footer>
          </main>
          <BottomNav />
        </PinGate>
      </body>
    </html>
  );
}
