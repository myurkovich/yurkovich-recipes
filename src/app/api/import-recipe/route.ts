import { NextResponse } from "next/server";
import { parseRecipeFromHtml } from "@/lib/recipe-parser";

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
  // Block private IPv4 ranges
  if (/^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) {
    return true;
  }
  return false;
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

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    let html = "";
    try {
      const res = await fetch(parsedUrl.toString(), {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
        },
      });

      if (!res.ok) {
        return NextResponse.json(
          {
            error:
              res.status === 403 || res.status === 401
                ? "That website blocked automatic importing (paywall or bot protection). Try another site or paste the steps below."
                : `Could not fetch that page (HTTP ${res.status}).`,
          },
          { status: 422 }
        );
      }

      html = await res.text();
    } catch (err) {
      const aborted = err instanceof Error && err.name === "AbortError";
      return NextResponse.json(
        {
          error: aborted
            ? "That website took too long to respond. Try again or enter the recipe manually."
            : "Could not connect to that website. Double-check the link and try again.",
        },
        { status: 422 }
      );
    } finally {
      clearTimeout(timeout);
    }

    const recipe = parseRecipeFromHtml(html, parsedUrl.toString());
    if (!recipe) {
      return NextResponse.json(
        {
          error:
            "No structured recipe data was found on that page. Most food blogs work, while social posts or plain articles need manual entry.",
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
