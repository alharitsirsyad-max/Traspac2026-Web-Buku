/**
 * middleware.ts — Next.js Edge Middleware for route protection
 *
 * Runs on all routes except: /masuk, /daftar, /verifikasi-email,
 * /_next/**, /api/**, /favicon*, /public/**, /_gallery
 *
 * Logic:
 *   1. Call GET /me with the forwarded session cookie
 *   2. 401 → redirect to /masuk?next=<current-url>
 *   3. 403 + ACCOUNT_BLOCKED → redirect to /diblokir
 *   4. 200 + role 'user' + path starts with /admin → 403 response
 *   5. Otherwise → NextResponse.next()
 *
 * Requirements: 3.5, 3.6, 3.7, 3.8
 */

import { NextRequest, NextResponse } from 'next/server'

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api/v1'

interface MeResponse {
  data: {
    id: string
    role: 'user' | 'admin'
    [key: string]: unknown
  }
}

interface ApiErrorBody {
  code?: string
  message?: string
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl

  // Forward the cookie header from the incoming request
  const cookieHeader = request.headers.get('cookie') ?? ''

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/me`, {
      method: 'GET',
      headers: {
        cookie: cookieHeader,
      },
    })
  } catch {
    // Network error — allow through; the page itself will handle it
    return NextResponse.next()
  }

  // 401 Unauthorized → redirect to /masuk?next=<current-url>
  if (response.status === 401) {
    const loginUrl = new URL('/masuk', request.url)
    loginUrl.searchParams.set('next', pathname + request.nextUrl.search)
    return NextResponse.redirect(loginUrl)
  }

  // 403 → check if ACCOUNT_BLOCKED
  if (response.status === 403) {
    try {
      const body = (await response.json()) as ApiErrorBody
      if (body.code === 'ACCOUNT_BLOCKED') {
        return NextResponse.redirect(new URL('/diblokir', request.url))
      }
    } catch {
      // ignore JSON parse error — fall through to next()
    }
    return NextResponse.next()
  }

  // For non-200 responses other than 401/403, allow through
  if (!response.ok) {
    return NextResponse.next()
  }

  // 200 OK — parse user and check role-based access
  let me: MeResponse
  try {
    me = (await response.json()) as MeResponse
  } catch {
    return NextResponse.next()
  }

  // Role 'user' trying to access /admin/** → 403
  if (me.data.role === 'user' && pathname.startsWith('/admin')) {
    return new NextResponse(null, { status: 403 })
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!masuk|daftar|verifikasi-email|_next|api|favicon|_gallery).*)'],
}
