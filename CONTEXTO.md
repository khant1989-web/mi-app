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
- `supabase-datos-prueba.sql` / `supabase-borrar-datos-prueba.sql`: datos ficticios (documentos 90000…, correos @llegate.test; admins con clave Llegate2026).
- `pruebas/`: simulación de Supabase y prueba de permisos en PostgreSQL local.

## Base de datos
- Ver `supabase-llegate.sql` y la sección 5 de `FLUJO-LLEGATE.md`.
- Pantallas en cliente con PrimeReact 10; la seguridad vive en RLS + funciones (`remitir`, `responder_remision`, `cambiar_estado`, `buscar_documento`).
- La tabla `notas` (prueba inicial) sigue en la base pero ya no se usa.

## Decisiones y lecciones
- Variables públicas (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) van en `.env` dentro del repo: son públicas por diseño. En Vercel, marcar como *Secret* una variable con prefijo público impide que llegue al build.
- `vercel.json` fuerza el framework `nextjs`.
- Supabase Auth → Redirect URLs incluye `https://mi-app-two-chi.vercel.app/**`.
- "Código vanilla" para el usuario = funciones estándar y JS sencillo, sin TypeScript (se mantiene Next.js como base).
- Trabajo en rama `claude/...` → vista previa de Vercel → fusionar a `main` cuando el usuario lo apruebe.
- **Cuentas (validación):** el correo gratuito de Supabase permite ~2 correos/hora ("email rate limit exceeded").
  Crear cuentas a mano: Authentication → Users → Add user (marcar *Auto Confirm User*), luego asignar sede/rol en Administración → Usuarios.
  Si sale "Email not confirmed": `update auth.users set email_confirmed_at = now() where email = '...';`
  Clave olvidada: `update auth.users set encrypted_password = extensions.crypt('clave', extensions.gen_salt('bf')) where email = '...';`
- Talento humano ≠ cuenta de acceso: solo es la lista de responsables de compromisos.

## Pendiente
- **Hecho:** prototipo del Centro Llégate en producción (SQL ejecutado, superadmin y un profesional funcionando).
- **Siguiente:** validar flujo con los dueños del proceso (`FLUJO-LLEGATE.md`); ajustar formularios en `lib/llegate/catalogos.js`.
- Mejoras anotadas: traducir al español los errores de inicio de sesión de Supabase; reportes por sede/componente; editar/anular actividades; correo propio (SMTP) antes de la versión final.
- Después: dominio propio (comprar en Vercel → Settings → Domains; luego actualizar Site URL y Redirect URLs en Supabase).

## Preferencias del usuario
- Respuestas en español, directas y cortas, paso a paso, sin muchas opciones.
- Le gustan las analogías históricas.
