import { NextResponse, type NextRequest } from 'next/server';

function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>(['http://localhost:3000', 'http://localhost:3001']);
  if (process.env.NEXTAUTH_URL) {
    try {
      origins.add(new URL(process.env.NEXTAUTH_URL).origin);
    } catch {
      // Ignore malformed env URL
    }
  }
  if (process.env.ALLOWED_ORIGIN) {
    for (const item of process.env.ALLOWED_ORIGIN.split(',')) {
      const trimmed = item.trim();
      if (trimmed) origins.add(trimmed);
    }
  }
  return origins;
}

export function middleware(req: NextRequest) {
  const origin = req.headers.get('origin');
  const allowedOrigins = getAllowedOrigins();
  const isAllowedOrigin = Boolean(origin && allowedOrigins.has(origin));

  // Handle CORS preflight requests for API routes
  if (req.method === 'OPTIONS') {
    const preflight = new NextResponse(null, { status: isAllowedOrigin ? 204 : 403 });
    if (isAllowedOrigin && origin) {
      preflight.headers.set('Access-Control-Allow-Origin', origin);
      preflight.headers.set('Access-Control-Allow-Credentials', 'true');
      preflight.headers.set('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      preflight.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      preflight.headers.set('Vary', 'Origin');
    }
    return preflight;
  }

  const res = NextResponse.next();
  if (isAllowedOrigin && origin) {
    res.headers.set('Access-Control-Allow-Origin', origin);
    res.headers.set('Access-Control-Allow-Credentials', 'true');
    res.headers.set('Vary', 'Origin');
  }
  return res;
}

export const config = {
  matcher: ['/api/:path*'],
};
