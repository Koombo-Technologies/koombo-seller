import { NextRequest, NextResponse } from "next/server";
import { getServerBackendBaseUrl } from "@/lib/server-backend";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const authorization = req.headers.get("authorization") || "";
    if (!/^Bearer\s+\S+/i.test(authorization)) {
      return NextResponse.json({ success: false, error: "Sign in again before uploading product media." }, { status: 401 });
    }
    const incoming = await req.formData();
    const file = incoming.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose a photo or video to upload." }, { status: 400 });
    }
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      return NextResponse.json({ error: "Only image and video files can be uploaded." }, { status: 400 });
    }
    const maxBytes = file.type.startsWith("video/") ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json({ error: `This ${file.type.startsWith("video/") ? "video" : "photo"} exceeds the upload size limit.` }, { status: 413 });
    }

    const backend = getServerBackendBaseUrl(req.url);
    if (!backend.url) {
      console.error("[seller-api:upload] Backend configuration error:", backend.error);
      return NextResponse.json(
        { error: backend.error || "The backend URL is not configured." },
        { status: 503 },
      );
    }

    const outgoing = new FormData();
    outgoing.append("file", file, file.name);
    console.info("[seller-api:upload] Forwarding authenticated media upload to persistent backend storage.");
    const response = await fetch(`${backend.url}/api/media/upload`, {
      method: "POST",
      headers: { Authorization: authorization },
      body: outgoing,
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
    const data = await response.json().catch(() => null);
    const media = data?.media;
    if (!response.ok || !media?.secure_url || !media?.public_id) {
      console.error("[seller-api:upload] Backend media upload failed:", response.status);
      return NextResponse.json(
        { error: data?.error || data?.message || "The media upload service could not save this file." },
        { status: response.ok ? 502 : response.status },
      );
    }
    return NextResponse.json({ success: true, url: String(media.secure_url), media });
  } catch (error) {
    console.error("[seller-api:upload] Media upload failed:", error);
    const code = error instanceof Error && error.name === "TimeoutError" ? "UPLOAD_TIMEOUT" : "UPLOAD_FAILED";
    return NextResponse.json(
      {
        error: error instanceof Error && error.name === "TimeoutError"
          ? "The media upload took too long. Please try again."
          : "Media upload failed. Please try again.",
        code,
      },
      { status: code === "UPLOAD_TIMEOUT" ? 504 : 502 },
    );
  }
}
