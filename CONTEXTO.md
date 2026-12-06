# Contexto del proyecto mi-app

## Stack (funcionando en producción)
- **Next.js 16** (App Router, JavaScript, sin TypeScript), migrado desde React + Vite.
- **Supabase**: base de datos + Auth (correo y contraseña). Proyecto `ppiiiputhhzvlgrwcdzc`.
- **Vercel**: despliegue automático en cada push a `main`. URL: https://mi-app-two-chi.vercel.app
- **GitHub**: https://github.com/khant1989-web/mi-app

## Estructura
- `app/layout.js`, `app/globals.css`: layout y estilos base (tema oscuro, CSS simple, sin librería de UI).
- `app/login/page.js`: iniciar sesión / registrarse (cliente).
- `app/notas/page.js` + `actions.js`: notas del usuario (Server Component + Server Actions: agregar, editar, borrar, cerrar sesión).
- `app/auth/callback/route.js`: recibe el enlace de confirmación del correo.
- `lib/supabase/client.js`, `server.js`: clientes de Supabase (`@supabase/ssr`).
- `proxy.js`: renueva la sesión y protege `/notas`.
- `supabase.sql`, `supabase-auth.sql`: SQL de la base de datos.

## Base de datos
- Tabla `notas` (id, texto, creado, user_id) con RLS: cada usuario solo ve, crea, edita y borra sus notas.

## Decisiones y lecciones
- Variables públicas (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) van en `.env` dentro del repo: son públicas por diseño. En Vercel, marcar como *Secret* una variable con prefijo público impide que llegue al build.
- `vercel.json` fuerza el framework `nextjs`.
- Supabase Auth → Redirect URLs incluye `https://mi-app-two-chi.vercel.app/**`.

## Pendiente
- **Siguiente:** diseño de la app.
- Después: dominio propio (comprar en Vercel → Settings → Domains; luego actualizar Site URL y Redirect URLs en Supabase).

## Preferencias del usuario
- Respuestas en español, directas y cortas, paso a paso, sin muchas opciones.
- Le gustan las analogías históricas.
