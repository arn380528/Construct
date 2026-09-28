import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANT: DO NOT REMOVE auth.getUser()
  // This refreshes the session cookie if needed.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Define protected and auth routes
  const pathname = request.nextUrl.pathname;
  const isProtectedRoute =
    pathname.startsWith('/client') ||
    pathname.startsWith('/contractor') ||
    pathname.startsWith('/admin');
  const isAuthRoute = pathname.startsWith('/login') || pathname.startsWith('/signup');

  // If not logged in and accessing protected route, redirect to login
  if (!user && isProtectedRoute) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  // If logged in and accessing auth pages, redirect to dashboard
  if (user && isAuthRoute) {
    const url = request.nextUrl.clone();
    // We need to fetch the profile to determine role-based redirect
    // For middleware, we'll redirect to a generic handler and let the layout handle role routing
    // The simplest approach: use the user metadata from signup
    const role = user.user_metadata?.role;
    if (role === 'contractor') {
      url.pathname = '/contractor';
    } else if (role === 'admin') {
      url.pathname = '/admin';
    } else {
      url.pathname = '/client';
    }
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
