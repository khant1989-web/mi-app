import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

// Corre antes de cada página: renueva la sesión y protege todo salvo /login y /auth
export async function proxy(request) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(lista) {
          lista.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          lista.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const ruta = request.nextUrl.pathname

  const publica = ruta.startsWith('/login') || ruta.startsWith('/auth')
  if (!user && !publica) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  if (user && (ruta === '/login' || ruta === '/')) {
    return NextResponse.redirect(new URL('/inicio', request.url))
  }
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|ico)$).*)'],
}
