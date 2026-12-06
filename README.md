# mi-app — Next.js + Supabase + Vercel

## Correr en local
```
npm install
npm run dev
```
Abre http://localhost:3000

## Estructura
- `app/login` — inicio de sesión / registro (cliente)
- `app/notas` — notas del usuario (servidor + Server Actions)
- `app/auth/callback` — recibe el enlace de confirmación del correo
- `lib/supabase` — clientes de Supabase (navegador y servidor)
- `proxy.js` — renueva la sesión y protege /notas
- `supabase.sql`, `supabase-auth.sql` — SQL de la base de datos
