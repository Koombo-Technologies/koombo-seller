import { NextRequest, NextResponse } from "next/server";
import { getServerBackendBaseUrl } from "../../../lib/server-backend";

export async function GET(req: NextRequest) {
  const authorization = req.headers.get("authorization");
  if (!authorization || !/^Bearer\s+\S+/i.test(authorization)) {
    return NextResponse.json({ success: false, error: "Please sign in again to view sold items." }, { status: 401 });
  }

  const incoming = new URL(req.url);
  const sellerId = incoming.searchParams.get("sellerId");
  if (!sellerId) {
    return NextResponse.json({ success: false, error: "A sellerId is required to view sold items." }, { status: 400 });
  }

  const backend = getServerBackendBaseUrl(req.url);
  if (!backend.url) {
    return NextResponse.json({ success: false, error: backend.error || "The seller service is unavailable." }, { status: 503 });
  }

  const target = new URL(`${backend.url}/api/listings`);
  target.searchParams.set("sellerId", sellerId);
  target.searchParams.set("status", "sold");
  target.searchParams.set("limit", incoming.searchParams.get("limit") || "50");
  target.searchParams.set("page", incoming.searchParams.get("page") || "1");

  try {
    const response = await fetch(target, {
      headers: { Authorization: authorization },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const result = await response.json().catch(() => ({}));
    return NextResponse.json({
      ...result,
      success: response.ok && result?.success !== false,
      data: Array.isArray(result?.data) ? result.data : [],
      total: Number(result?.total) || 0,
      page: Number(result?.page) || 1,
      pages: Number(result?.pages) || 1,
      source: "sold-listings",
    }, { status: response.status });
  } catch (error) {
    console.error("Could not fetch seller sold listings", error);
    return NextResponse.json({ success: false, error: "Sold-item activity is temporarily unavailable." }, { status: 503 });
  }
}
