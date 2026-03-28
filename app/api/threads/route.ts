import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/** Returns true only for actual post content images (not logos, icons, etc.) */
function isContentImage(url: string): boolean {
  // Must be a CDN image
  const isCdn =
    url.includes("fbcdn.net") ||
    url.includes("cdninstagram.com") ||
    url.includes("scontent") ||
    url.includes("threads.net/image");
  if (!isCdn) return false;

  // Must have a content path (t51.* or t50.*)
  if (!url.includes("/t51.") && !url.includes("/t50.")) return false;

  // Reject known non-content paths
  if (url.includes("profile_pic")) return false;
  if (url.includes("s150x150") || url.includes("s64x64") || url.includes("s32x32")) return false;
  // Threads logo / app icon assets often live on /mt/ or rsrc paths
  if (url.includes("/mt/") || url.includes("rsrc.php")) return false;

  return true;
}

function normalizeThreadsUrl(url: string): string {
  let normalized = url.replace(/threads\.com/gi, "threads.net");
  normalized = normalized.replace(/\/media\/?$/, "");
  return normalized;
}

function extractThreadsId(url: string): string | null {
  const normalized = normalizeThreadsUrl(url);
  const patterns = [
    /threads\.net\/@[\w.]+\/post\/([\w-]+)/i,
    /threads\.net\/t\/([\w-]+)/i,
    /threads\.net\/[\w.]+\/post\/([\w-]+)/i,
  ];
  for (const pattern of patterns) {
    const match = normalized.match(pattern);
    if (match) return match[1];
  }
  return null;
}

function extractUsername(url: string): string {
  const normalized = normalizeThreadsUrl(url);
  const match = normalized.match(/threads\.net\/@([\w.]+)/i);
  return match ? match[1] : "unknown";
}

/** Recursively walk a JSON object and collect all image candidate URLs */
function collectImageUrls(obj: unknown, found: Set<string>): void {
  if (!obj || typeof obj !== "object") return;

  if (Array.isArray(obj)) {
    for (const item of obj) collectImageUrls(item, found);
    return;
  }

  const record = obj as Record<string, unknown>;

  // Handle image_versions2 structure (Instagram/Threads CDN format)
  if (record.image_versions2 && typeof record.image_versions2 === "object") {
    const iv2 = record.image_versions2 as Record<string, unknown>;
    if (Array.isArray(iv2.candidates)) {
      // Pick highest resolution candidate
      let bestUrl = "";
      let bestArea = 0;
      for (const c of iv2.candidates as Array<Record<string, unknown>>) {
        if (typeof c.url === "string") {
          const w = typeof c.width === "number" ? c.width : 0;
          const h = typeof c.height === "number" ? c.height : 0;
          const area = w * h;
          if (area > bestArea) {
            bestArea = area;
            bestUrl = c.url;
          } else if (bestArea === 0 && !bestUrl) {
            bestUrl = c.url; // fallback, take whatever we get
          }
        }
      }
      if (bestUrl) found.add(bestUrl);
    }
  }

  // Handle carousel_media (array of per-slide objects with image_versions2)
  if (Array.isArray(record.carousel_media)) {
    for (const slide of record.carousel_media as unknown[]) {
      collectImageUrls(slide, found);
    }
  }

  // Recurse into all other keys
  for (const key of Object.keys(record)) {
    if (key !== "image_versions2" && key !== "carousel_media") {
      collectImageUrls(record[key], found);
    }
  }
}

/** Extract all image URLs from Threads embed / direct page HTML */
function extractImageUrls(html: string): string[] {
  const found = new Set<string>();

  // -----------------------------------------------------------------------
  // Strategy 1: Parse JSON blobs from script tags
  // Threads injects Apollo / Relay data in <script> tags as:
  //   require("TimeSliceImplementation").push(...)
  //   or window.__additionalData = {...}
  //   or __RELAY_STORE__ / __bbox
  // We try to extract any JSON-looking structures containing image data.
  // -----------------------------------------------------------------------
  const scriptRegex = /<script[^>]*>([\s\S]*?)<\/script>/gi;
  let scriptMatch: RegExpExecArray | null;
  while ((scriptMatch = scriptRegex.exec(html)) !== null) {
    const content = scriptMatch[1];
    if (!content.includes("image_versions2") && !content.includes("carousel_media")) {
      continue;
    }

    // Try to find JSON objects within the script content
    // They may be inside push(...) or assignment = {...}
    const jsonCandidateRegex = /\{[\s\S]*"image_versions2"[\s\S]*?\}/g;
    let jMatch: RegExpExecArray | null;
    while ((jMatch = jsonCandidateRegex.exec(content)) !== null) {
      // Walk backwards to find the real start of this JSON object
      let raw = jMatch[0];
      // Try to parse progressively larger slices from the rough match position
      const startIdx = content.indexOf(raw);
      // Try the raw match first
      tryParseJson(content, startIdx, found);
    }
  }

  // -----------------------------------------------------------------------
  // Strategy 2: Regex hunt for CDN URLs directly (JSON-escaped or plain)
  // These are raw cdn urls in script data: scontent* / fbcdn.net / cdninstagram
  // Pattern covers both plain and JSON-escaped forward slashes
  // -----------------------------------------------------------------------
  const cdnUrlRegex = /https?:(?:\\\/\\\/|\/\/)(?:scontent[^"'\s<>\\]*|[^"'\s<>\\]*fbcdn\.net[^"'\s<>\\]*|[^"'\s<>\\]*cdninstagram\.com[^"'\s<>\\]*)\.(?:jpg|jpeg|png|webp)(?:[^"'\s<>\\]*)/gi;
  let cdnMatch: RegExpExecArray | null;
  while ((cdnMatch = cdnUrlRegex.exec(html)) !== null) {
    let url = cdnMatch[0];
    // Un-escape JSON slashes
    url = url.replace(/\\\//g, "/");
    url = url.replace(/\\u0026/g, "&");
    url = url.replace(/&amp;/g, "&");
    // Strip trailing junk that isn't part of the URL
    url = url.replace(/['"<>].*$/, "");
    if (url.includes("t51.") || url.includes("t50.")) {
      // Only content images, not thumbnails
      if (!url.includes("s150x150") && !url.includes("s64x64") && !url.includes("profile_pic")) {
        found.add(url);
      }
    }
  }

  // -----------------------------------------------------------------------
  // Strategy 3: og:image meta tags (fallback, usually gives 1 image only)
  // -----------------------------------------------------------------------
  const ogPatterns = [
    /<meta\s+(?:property|name)=["']og:image["']\s+content=["']([^"']+)["'][^>]*>/gi,
    /<meta\s+content=["']([^"']+)["']\s+(?:property|name)=["']og:image["'][^>]*>/gi,
  ];
  for (const regex of ogPatterns) {
    let match: RegExpExecArray | null;
    while ((match = regex.exec(html)) !== null) {
      let url = match[1];
      url = url.replace(/&amp;/g, "&");
      if (isContentImage(url)) {
        found.add(url);
      }
    }
  }

  // -----------------------------------------------------------------------
  // Deduplicate: group by base filename, keep highest resolution
  // Filter out non-content images (logos, icons, branding)
  // -----------------------------------------------------------------------
  const filtered = Array.from(found).filter(isContentImage);
  const result = deduplicateByResolution(filtered);
  return result;
}

/** Attempt to parse JSON at and around the found position and collect images */
function tryParseJson(content: string, startIdx: number, found: Set<string>): void {
  // Walk back to find the opening brace of the containing object
  let depth = 0;
  let start = -1;
  for (let i = startIdx; i >= 0; i--) {
    if (content[i] === "}") depth++;
    else if (content[i] === "{") {
      if (depth === 0) {
        start = i;
        break;
      }
      depth--;
    }
  }
  if (start === -1) start = startIdx;

  // Walk forward to find matching closing brace
  depth = 0;
  let end = -1;
  for (let i = start; i < content.length; i++) {
    if (content[i] === "{") depth++;
    else if (content[i] === "}") {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end === -1) return;

  const slice = content.substring(start, end + 1);
  try {
    const parsed = JSON.parse(slice);
    collectImageUrls(parsed, found);
  } catch {
    // Not valid JSON, skip
  }
}

function getImageBaseKey(url: string): string {
  const match = url.match(/\/([\w-]+_n\.\w+)(?:\?|$)/);
  return match ? match[1] : url;
}

function getImageResolution(url: string): number {
  const sizeMatch = url.match(/[_s]s?(\d+)x(\d+)/);
  if (sizeMatch) return parseInt(sizeMatch[1]) * parseInt(sizeMatch[2]);
  const pSizeMatch = url.match(/p(\d+)x(\d+)/);
  if (pSizeMatch) return parseInt(pSizeMatch[1]) * parseInt(pSizeMatch[2]);
  return 999999999; // No size modifier = original = highest
}

function deduplicateByResolution(urls: string[]): string[] {
  const byBase = new Map<string, { url: string; resolution: number }>();
  for (const url of urls) {
    const base = getImageBaseKey(url);
    const res = getImageResolution(url);
    const existing = byBase.get(base);
    if (!existing || res > existing.resolution) {
      byBase.set(base, { url, resolution: res });
    }
  }
  return Array.from(byBase.values()).map((v) => v.url);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { url } = body;

    if (!url || typeof url !== "string") {
      return Response.json({ error: "Please provide a valid URL" }, { status: 400 });
    }

    if (!url.includes("threads.net") && !url.includes("threads.com")) {
      return Response.json({ error: "Please provide a valid Threads URL" }, { status: 400 });
    }

    const postId = extractThreadsId(url);
    const username = extractUsername(url);

    if (!postId) {
      return Response.json({ error: "Could not extract post ID from the URL" }, { status: 400 });
    }

    const directUrl = `https://www.threads.net/@${username}/post/${postId}`;
    const embedUrl = `https://www.threads.net/@${username}/post/${postId}/embed`;

    const crawlerUA = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
    const browserUA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

    const attempts = [
      { url: embedUrl, ua: crawlerUA },
      { url: directUrl, ua: crawlerUA },
      { url: embedUrl, ua: browserUA },
      { url: directUrl, ua: browserUA },
    ];

    let images: string[] = [];

    for (const attempt of attempts) {
      try {
        const response = await fetch(attempt.url, {
          headers: {
            "User-Agent": attempt.ua,
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5",
            "Cache-Control": "no-cache",
            Referer: "https://www.google.com/",
          },
          redirect: "follow",
        });

        if (!response.ok) continue;

        const html = await response.text();
        images = extractImageUrls(html);
        if (images.length > 0) break;
      } catch {
        continue;
      }
    }

    if (images.length === 0) {
      return Response.json(
        {
          error:
            "No images found in this post. The post might contain only text or video content, or Threads may require login to view it.",
        },
        { status: 404 }
      );
    }

    return Response.json({ images, username, postId, count: images.length });
  } catch {
    return Response.json(
      { error: "Failed to process the request. Please try again." },
      { status: 500 }
    );
  }
}
