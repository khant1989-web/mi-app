import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// El enlace del correo de confirmación llega aquí con ?code=...
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(`${origin}/inicio`)
  }
  return NextResponse.redirect(`${origin}/login`)
}
