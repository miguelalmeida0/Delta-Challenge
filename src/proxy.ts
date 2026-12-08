import { NextRequest, NextResponse } from 'next/server';
import { validDemoAuth } from './server/demo/auth';
export function proxy(request: NextRequest) {
  if (!process.env.VERCEL && process.env.AVA_DEMO_MODE !== 'true') return NextResponse.next();
  const password = process.env.AVA_DEMO_PASSWORD;
  if (!password || !process.env.DATABASE_URL) return new NextResponse('Demo configuration is unavailable.', {status:503});
  if (!validDemoAuth(request.headers.get('authorization'), password)) return new NextResponse('Private Delta demo. Enter the supplied access credentials.', {
    status:401, headers:{'WWW-Authenticate':'Basic realm="Ava Delta demo", charset="UTF-8"','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'},
  });
  const response=NextResponse.next();response.headers.set('X-Robots-Tag','noindex, nofollow');response.headers.set('Cache-Control','private, no-store');return response;
}
export const config={matcher:['/((?!_next/static|_next/image|fonts/|favicon.ico).*)']};
