"use client";

import { BarChart3, BookOpen, Dices, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "Recipes", icon: BookOpen },
  { href: "/grocery", label: "Grocery", icon: ShoppingCart },
  { href: "/randomizer", label: "Pick", icon: Dices },
  { href: "/stats", label: "Stats", icon: BarChart3 },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 safe-bottom">
      <div className="max-w-lg mx-auto grid grid-cols-4">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/"
              ? pathname === "/" || pathname.startsWith("/recipes")
              : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center py-2.5 min-h-[56px] text-xs font-medium transition ${
                isActive
                  ? "text-terracotta-600"
                  : "text-stone-400 hover:text-stone-700"
              }`}
            >
              <Icon
                className={`w-5 h-5 mb-1 ${
                  isActive ? "stroke-[2.3]" : "stroke-[1.8]"
                }`}
              />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
