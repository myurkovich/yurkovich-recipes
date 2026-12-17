"use client";

import { KITCHEN_NAME } from "@/lib/types";
import { useEffect, useState } from "react";

const REQUIRED_PIN = (process.env.NEXT_PUBLIC_HOUSEHOLD_PIN || "").trim();
const STORAGE_KEY = "hr_unlocked_pin_v1";

export function PinGate({ children }: { children: React.ReactNode }) {
  const [unlocked, setUnlocked] = useState(!REQUIRED_PIN);
  const [input, setInput] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!REQUIRED_PIN) {
      setUnlocked(true);
      return;
    }
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === REQUIRED_PIN) {
        setUnlocked(true);
      }
    } catch {
      // ignore
    }
  }, []);

  if (unlocked) return <>{children}</>;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (input.trim() === REQUIRED_PIN) {
      try {
        window.localStorage.setItem(STORAGE_KEY, REQUIRED_PIN);
      } catch {
        // ignore
      }
      setUnlocked(true);
      setError(false);
    } else {
      setError(true);
      setInput("");
    }
  }

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xs bg-white rounded-3xl shadow-sm border border-stone-200 p-7 text-center"
      >
        <img
          src="/simmer-icon.png"
          alt="Simmer"
          className="w-14 h-14 object-contain mx-auto mb-3"
        />
        <h1 className="text-xl font-bold text-[#0F2547] mb-0.5">
          {KITCHEN_NAME}
        </h1>
        <p className="text-[11px] font-medium text-stone-400 mb-3">
          by YurkWorks
        </p>
        <p className="text-sm text-stone-500 mb-5">
          Enter your household PIN to unlock
        </p>
        <input
          type="password"
          inputMode="numeric"
          autoFocus
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setError(false);
          }}
          placeholder="PIN"
          className="w-full text-center text-2xl tracking-[0.4em] font-semibold px-4 py-3 rounded-2xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-terracotta-500 mb-3"
        />
        {error && (
          <p className="text-xs text-red-600 mb-3">Incorrect PIN. Try again.</p>
        )}
        <button
          type="submit"
          className="w-full min-h-[46px] rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 active:scale-[0.99] text-white font-medium transition"
        >
          Unlock
        </button>
      </form>
    </div>
  );
}
