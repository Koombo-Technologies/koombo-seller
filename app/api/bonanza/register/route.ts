import { NextResponse } from 'next/server';

const BACKEND_URL = (process.env.NEXT_PUBLIC_API_BASE || process.env.NEXT_PUBLIC_API_URL || 'https://koombo-back.onrender.com').replace(/\/+$/, '');

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const upstream = await fetch(`${BACKEND_URL}/api/bonanza/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
    const payload = await upstream.json().catch(() => ({ success: false, error: 'Invalid backend response.' }));
    return NextResponse.json(payload, { status: upstream.status });
  } catch {
    return NextResponse.json({ success: false, error: 'The Koombo service is temporarily unavailable.' }, { status: 503 });
  }
}
