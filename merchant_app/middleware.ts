import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const token =
    req.cookies.get('krishi_token')?.value ??
    req.headers.get('authorization')?.replace('Bearer ', '');

  let role: string | null = null;

  if (token) {
    try {
      const secretStr = process.env.JWT_SECRET;
      console.log('[Middleware] Validating token with secret length:', secretStr?.length);
      const secret = new TextEncoder().encode(secretStr!);
      const { payload } = await jwtVerify(token, secret);
      role = (payload as any).role ?? null;
      console.log('[Middleware] Token validated. Role:', role);
    } catch (err: any) {
      console.error('[Middleware] JWT Validation Failed:', err.message);
      role = null;
    }
  } else {
    console.log('[Middleware] No token found in cookies or headers');
  }

  // Not authenticated → redirect to farmer login
  if (!role) {
    return NextResponse.redirect(new URL('http://localhost:3001/login'));
  }

  // Authenticated but not a merchant → forbidden
  if (role !== 'merchant') {
    return NextResponse.redirect(new URL('http://localhost:3001/unauthorized'));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/merchant/:path*'],
};
