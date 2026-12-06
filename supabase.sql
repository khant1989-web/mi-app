-- Ejecutar en Supabase > SQL Editor
create table notas (
  id bigint generated always as identity primary key,
  texto text not null,
  creado timestamptz default now()
);
alter table notas enable row level security;
create policy "leer publico" on notas for select using (true);
create policy "insertar publico" on notas for insert with check (true);
