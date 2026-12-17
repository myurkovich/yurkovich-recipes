"use client";

import { Star } from "lucide-react";

interface StarRatingProps {
  value: number | null;
  onChange?: (next: number) => void;
  size?: "sm" | "md";
  label?: string;
}

export function StarRating({
  value,
  onChange,
  size = "md",
  label,
}: StarRatingProps) {
  const iconClass = size === "sm" ? "w-4 h-4" : "w-5 h-5";

  return (
    <div className="flex items-center gap-2">
      {label && (
        <span className="text-xs font-medium text-stone-600 min-w-[64px] truncate">
          {label}
        </span>
      )}
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = (value ?? 0) >= star;
          return (
            <button
              key={star}
              type="button"
              disabled={!onChange}
              onClick={() => onChange?.(star)}
              aria-label={`Rate ${star} stars`}
              className={`p-1 rounded-lg transition ${
                onChange ? "active:scale-90 hover:bg-amber-50" : "cursor-default"
              }`}
            >
              <Star
                className={`${iconClass} ${
                  filled
                    ? "fill-amber-400 text-amber-400"
                    : "fill-transparent text-stone-300"
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
