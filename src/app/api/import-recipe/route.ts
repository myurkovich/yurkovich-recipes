import { NextResponse } from "next/server";
import {
  parseRecipeFromHtml,
  parseRecipeFromText,
  type ImportedRecipeData,
} from "@/lib/recipe-parser";

function isBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === "localhost" ||
    h === "0.0.0.0" ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    h === "::1"
  ) {
    return true;
  }
  if (/^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) {
    return true;
  }
  return false;
}

async function fetchWithTimeout(
  url: string,
  headers: Record<string, string>,
  ms = 9000
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers,
    });
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      url?: string;
    } | null;

    const rawUrl = body?.url?.trim();
    if (!rawUrl) {
      return NextResponse.json(
        { error: "Please paste a recipe link first." },
        { status: 400 }
      );
    }

    const normalized = /^https?:\/\//i.test(rawUrl)
      ? rawUrl
      : `https://${rawUrl}`;

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(normalized);
    } catch {
      return NextResponse.json(
        { error: "That doesn't look like a valid web link." },
        { status: 400 }
      );
    }

    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      return NextResponse.json(
        { error: "Only http and https links are supported." },
        { status: 400 }
      );
    }

    if (isBlockedHostname(parsedUrl.hostname)) {
      return NextResponse.json(
        { error: "Local or private network links cannot be imported." },
        { status: 400 }
      );
    }

    const targetUrl = parsedUrl.toString();
    let recipe: ImportedRecipeData | null = null;
    let blockedBySite = false;

    // Tier 1: Direct fetch with full desktop Chrome browser headers
    try {
      const res = await fetchWithTimeout(
        targetUrl,
        {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
          "Cache-Control": "no-cache",
          "Sec-Fetch-Dest": "document",
          "Sec-Fetch-Mode": "navigate",
          "Sec-Fetch-Site": "none",
          "Sec-Fetch-User": "?1",
          "Upgrade-Insecure-Requests": "1",
        },
        8500
      );

      if (res.ok) {
        const html = await res.text();
        recipe = parseRecipeFromHtml(html, targetUrl);
      } else if (res.status === 401 || res.status === 403 || res.status === 429) {
        blockedBySite = true;
      }
    } catch {
      // Fall through to Tier 2 reader fallback
    }

    // Tier 2: Free reader fallback (handles many Cloudflare-protected recipe sites)
    if (!recipe) {
      try {
        const readerUrl = `https://r.jina.ai/${targetUrl}`;
        const readerRes = await fetchWithTimeout(
          readerUrl,
          {
            Accept: "text/plain",
            "X-Return-Format": "markdown",
          },
          11000
        );
        if (readerRes.ok) {
          const markdown = await readerRes.text();
          if (
            markdown &&
            !/just a moment|enable javascript and cookies|access denied|attention required/i.test(
              markdown.slice(0, 600)
            )
          ) {
            recipe = parseRecipeFromText(markdown, targetUrl);
          }
        }
      } catch {
        // Both tiers failed
      }
    }

    if (!recipe) {
      return NextResponse.json(
        {
          blocked: blockedBySite,
          error:
            "That site blocked automatic link fetching. Tap “Paste Recipe” above to copy-paste the recipe card instead—it works on every site.",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({ recipe });
  } catch {
    return NextResponse.json(
      { error: "Something went wrong while importing that link." },
      { status: 500 }
    );
  }
}
