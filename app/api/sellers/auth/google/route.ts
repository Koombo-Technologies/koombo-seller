import { NextRequest, NextResponse } from 'next/server';
import { getServerBackendBaseUrl } from '../../../../../lib/server-backend';

export const runtime = 'nodejs';
export const maxDuration = 60;
const GOOGLE_AUTH_TIMEOUT_MS = 45_000;

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'A valid Google sign-in request is required.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'A valid Google sign-in request is required.' }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  const credential = String(payload.credential || payload.googleIdToken || payload.idToken || '');
  if (!credential) return NextResponse.json({ error: 'Google credential is required.' }, { status: 400 });

  const backend = getServerBackendBaseUrl(request.url);
  if (!backend.url) {
    console.error('[seller-google-auth] Backend URL configuration error:', backend.error);
    return NextResponse.json({ error: 'Seller authentication is temporarily unavailable.' }, { status: 503 });
  }

  try {
    const response = await fetch(`${backend.url}/api/sellers/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(GOOGLE_AUTH_TIMEOUT_MS),
      body: JSON.stringify({ ...payload, credential }),
    });
    const data = await response.json().catch(() => null);
    return NextResponse.json(data || { error: 'Seller service returned an invalid response.' }, { status: response.status });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    console.error('[seller-google-auth]', error instanceof Error ? error.message : error);
    const message = timedOut
      ? 'The seller service took too long to respond. Please try again.'
      : 'Could not reach the seller authentication service. Please try again.';
    return NextResponse.json({ success: false, error: message, code: timedOut ? 'SELLER_AUTH_TIMEOUT' : 'SELLER_AUTH_UPSTREAM_ERROR' }, { status: timedOut ? 504 : 502 });
  }
}
