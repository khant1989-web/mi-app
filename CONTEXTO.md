# Contexto del proyecto mi-app

## Stack (funcionando en producción)
- **Next.js 16** (App Router, JavaScript, sin TypeScript), migrado desde React + Vite.
- **Supabase**: base de datos + Auth (correo y contraseña). Proyecto `ppiiiputhhzvlgrwcdzc`.
- **Vercel**: despliegue automático en cada push a `main`. URL: https://mi-app-two-chi.vercel.app
- **GitHub**: https://github.com/khant1989-web/mi-app

## Aplicación: Centro Llégate
Gestión de beneficiarios (PcD y cuidadores) en 3 sedes. Flujo, roles y decisiones: **`FLUJO-LLEGATE.md`**.

## Estructura
- `app/layout.js`, `app/globals.css`: layout raíz, paleta y estilos.
- `app/tema/`: tema PrimeReact (Lara Light) con la paleta; se regenera con `node scripts/generar-tema.mjs`.
- `app/login/page.js`: iniciar sesión / crear cuenta.
- `app/(app)/layout.js` + `contexto.js`: barra, perfil del usuario, sedes y avisos (`useApp()`).
- `app/(app)/inicio`, `beneficiarios`, `beneficiarios/nuevo`, `beneficiarios/[id]` (Caracterizacion, Plan, Actividades), `remisiones`, `admin`.
- `lib/llegate/catalogos.js`: formularios de caracterización, dominios, niveles, componentes.
- `lib/llegate/util.js`: fechas y mensajes de error.
- `proxy.js`: renueva la sesión y protege todo salvo `/login` y `/auth`.
- `supabase-llegate.sql`: base de datos completa (tablas, reglas RLS, flujos, bitácora).
- `pruebas/`: simulación de Supabase y prueba de permisos en PostgreSQL local.

## Base de datos
- Ver `supabase-llegate.sql` y la sección 5 de `FLUJO-LLEGATE.md`.
- Pantallas en cliente con PrimeReact 10; la seguridad vive en RLS + funciones (`remitir`, `responder_remision`, `cambiar_estado`, `buscar_documento`).
- La tabla `notas` (prueba inicial) sigue en la base pero ya no se usa.

## Decisiones y lecciones
- Variables públicas (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) van en `.env` dentro del repo: son públicas por diseño. En Vercel, marcar como *Secret* una variable con prefijo público impide que llegue al build.
- `vercel.json` fuerza el framework `nextjs`.
- Supabase Auth → Redirect URLs incluye `https://mi-app-two-chi.vercel.app/**`.

## Pendiente
- **Hecho:** diseño y prototipo funcional del Centro Llégate (rama `claude/centro-llegate`).
- **Siguiente:** validar flujo con los dueños del proceso; ajustar formularios.
- Después: dominio propio (comprar en Vercel → Settings → Domains; luego actualizar Site URL y Redirect URLs en Supabase).

## Preferencias del usuario
- Respuestas en español, directas y cortas, paso a paso, sin muchas opciones.
- Le gustan las analogías históricas.
