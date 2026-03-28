import { NextRequest } from "next/server";
import sharp from "sharp";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const imageUrl = searchParams.get("url");

    if (!imageUrl || !imageUrl.startsWith("https://")) {
      return Response.json({ error: "Missing or invalid image URL" }, { status: 400 });
    }

    // Validate it's a CDN URL (security measure)
    const validDomains = [
      "cdninstagram.com",
      "fbcdn.net",
      "instagram.com",
      "threads.net",
    ];
    const isValidDomain = validDomains.some((domain) =>
      imageUrl.includes(domain)
    );

    if (!isValidDomain) {
      return Response.json({ error: "Invalid image source" }, { status: 400 });
    }

    const response = await fetch(imageUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Referer: "https://www.threads.net/",
      },
    });

    if (!response.ok) {
      return Response.json(
        { error: "Failed to fetch image" },
        { status: response.status }
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    const originalBuffer = Buffer.from(arrayBuffer);

    // Convert any image to high-quality JPG using sharp
    const jpgBuffer = await sharp(originalBuffer)
      .jpeg({ quality: 95 })
      .toBuffer();

    const filename = `threadsave_${Date.now()}.jpg`;

    return new Response(new Uint8Array(jpgBuffer), {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": jpgBuffer.byteLength.toString(),
        // Maximum caching for immutable CDN assets: zero-cost scaling at the Edge
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return Response.json(
      { error: "Failed to download image" },
      { status: 500 }
    );
  }
}
