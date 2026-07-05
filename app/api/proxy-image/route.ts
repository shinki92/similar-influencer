import { NextRequest, NextResponse } from "next/server";

// 허용된 이미지 호스트만 프록시 (SSRF 방지)
const ALLOWED_HOST_SUFFIXES = [
  ".cdninstagram.com",
  ".fbcdn.net",
  ".ggpht.com", // 유튜브 채널 썸네일
  ".ytimg.com", // 유튜브 영상 썸네일
];

// 인스타그램 이미지 프록시 (CORS 우회)
export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url");
  if (!url) {
    return NextResponse.json({ error: "url 파라미터 필요" }, { status: 400 });
  }

  // 도메인 검증
  let hostname: string;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") {
      return NextResponse.json({ error: "https만 허용" }, { status: 400 });
    }
    hostname = parsed.hostname;
  } catch {
    return NextResponse.json({ error: "잘못된 URL" }, { status: 400 });
  }

  const allowed = ALLOWED_HOST_SUFFIXES.some((suffix) =>
    hostname.endsWith(suffix)
  );
  if (!allowed) {
    return NextResponse.json({ error: "허용되지 않은 도메인" }, { status: 403 });
  }

  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Referer: "https://www.instagram.com/",
      },
    });

    if (!response.ok) {
      return new NextResponse(null, { status: response.status });
    }

    const buffer = await response.arrayBuffer();
    const contentType = response.headers.get("content-type") || "image/jpeg";

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400", // 24시간 캐시
      },
    });
  } catch {
    return new NextResponse(null, { status: 500 });
  }
}
