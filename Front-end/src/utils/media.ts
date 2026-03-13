/**
 * media.ts — Shared media helpers used by HoverCard, Stories, FeaturedTools, etc.
 *
 * Centralises the logic for resolving an image or video source so every
 * component handles the same edge-cases identically:
 *   1. base64 data-URI  (imageData / videoData from the backend)
 *   2. Absolute URL      (https://…)
 *   3. Webpack/Vite import (already an absolute path after bundling)
 *   4. Relative backend path (/uploads/…) — prepended with API origin
 *   5. Fallback placeholder
 */

const API_ORIGIN = "http://localhost:4000"; // change if your backend lives elsewhere

const PLACEHOLDER = "/images/placeholder.png";

/**
 * Resolve the best available image source.
 *
 * Accepts any number of candidate strings (in priority order).
 * Returns the first truthy, non-empty value — normalised so relative
 * backend paths are turned into absolute URLs.
 *
 * Usage:
 *   resolveImageSrc(tool.imageData, tool.image)
 *   resolveImageSrc(story.imageData, story.imageUrl)
 */
export function resolveImageSrc(
  ...candidates: (string | null | undefined)[]
): string {
  for (const src of candidates) {
    if (!src || !src.trim()) continue;

    // Already a data-URI or absolute URL or bundled asset (starts with /)
    if (
      src.startsWith("data:") ||
      src.startsWith("http://") ||
      src.startsWith("https://") ||
      src.startsWith("blob:")
    ) {
      return src;
    }

    // Vite/webpack bundled imports resolve to an absolute path starting with /
    // (e.g. "/assets/chatgpt-abc123.png") — return as-is
    if (src.startsWith("/")) {
      // If it looks like a backend upload path, prepend the API origin
      if (src.startsWith("/uploads")) {
        return `${API_ORIGIN}${src}`;
      }
      return src;
    }

    // Anything else: return as-is (relative path in current origin)
    return src;
  }

  return PLACEHOLDER;
}

/**
 * Same idea for video sources.  Returns "" when nothing is available so
 * callers can do a simple `if (videoSrc)` check.
 */
export function resolveVideoSrc(
  ...candidates: (string | null | undefined)[]
): string {
  for (const src of candidates) {
    if (!src || !src.trim()) continue;

    if (
      src.startsWith("data:") ||
      src.startsWith("http://") ||
      src.startsWith("https://") ||
      src.startsWith("blob:")
    ) {
      return src;
    }

    if (src.startsWith("/uploads")) {
      return `${API_ORIGIN}${src}`;
    }

    if (src.startsWith("/")) return src;

    return src;
  }

  return "";
}

/**
 * Detect whether a source string points to a video (vs. image).
 * Useful when the backend stores a single "mediaUrl" field.
 */
export function isVideoSrc(src: string): boolean {
  if (!src) return false;
  if (src.startsWith("data:video/")) return true;
  const ext = src.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  return ["mp4", "webm", "ogg", "mov"].includes(ext);
}
