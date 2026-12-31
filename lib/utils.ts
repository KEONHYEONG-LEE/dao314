import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type LocaleLang = "ko" | "en";

export function getTranslation(
  data: unknown,
  lang: LocaleLang = "en"
): string {
  if (!data) return "";
  if (typeof data === "string") return data;
  if (typeof data === "object" && !Array.isArray(data)) {
    const record = data as Record<string, unknown>;
    const preferred = record[lang];
    if (typeof preferred === "string") return preferred;
    const fallback = record.en;
    if (typeof fallback === "string") return fallback;
  }
  return "";
}

export function formatTimeAgo(
  dateString: string,
  lang: LocaleLang = "en"
): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  const timestamp = date.getTime();
  if (Number.isNaN(timestamp)) return "";

  const diffInSeconds = Math.max(
    0,
    Math.floor((Date.now() - timestamp) / 1000)
  );

  if (diffInSeconds < 60) return lang === "ko" ? "방금 전" : "just now";

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return lang === "ko" ? `${diffInMinutes}분 전` : `${diffInMinutes}m ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return lang === "ko" ? `${diffInHours}시간 전` : `${diffInHours}h ago`;
  }

  return date.toLocaleDateString(lang === "ko" ? "ko-KR" : "en-US");
}

export function isValidUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function stripHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<\/?[^>]+(>|$)/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .trim();
}
