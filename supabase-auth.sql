-- Ejecutar en Supabase > SQL Editor (después de supabase.sql)
-- 1. Cada nota pertenece a un usuario
alter table notas add column user_id uuid references auth.users default auth.uid();

-- 2. Quitar los permisos públicos de prueba
drop policy "leer publico" on notas;
drop policy "insertar publico" on notas;

-- 3. Cada usuario solo ve, crea, edita y borra SUS notas
create policy "ver mis notas" on notas for select to authenticated using (auth.uid() = user_id);
create policy "crear mis notas" on notas for insert to authenticated with check (auth.uid() = user_id);
create policy "editar mis notas" on notas for update to authenticated using (auth.uid() = user_id);
create policy "borrar mis notas" on notas for delete to authenticated using (auth.uid() = user_id);
