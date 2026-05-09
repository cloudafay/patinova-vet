export function proxy() {
  // No-op proxy - language switching is handled client-side
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)']
};
