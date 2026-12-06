-- =====================================================================
-- Centro Llégate · Base de datos (versión de validación)
-- Ejecutar completo en Supabase > SQL Editor (una sola vez).
-- La tabla "notas" anterior no se toca.
-- Detalle del flujo y las reglas: FLUJO-LLEGATE.md
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. SEDES (centros de costo)
-- ---------------------------------------------------------------------
create table sedes (
  id smallint primary key,
  nombre text not null unique,
  activa boolean not null default true
);
insert into sedes (id, nombre) values
  (1, 'Metropolitana'), (2, 'Ferry-Movil'), (3, 'San Camilo');

-- ---------------------------------------------------------------------
-- 2. USUARIOS DEL SISTEMA (perfil de cada cuenta de Supabase Auth)
--    rol: profesional (usuario general) | admin_sede | superadmin
-- ---------------------------------------------------------------------
create table usuarios (
  id uuid primary key references auth.users on delete cascade,
  correo text,
  nombre text,
  rol text not null default 'profesional'
    check (rol in ('profesional', 'admin_sede', 'superadmin')),
  sede_id smallint references sedes,
  activo boolean not null default true,
  creado timestamptz not null default now()
);

-- Cada cuenta nueva crea su perfil como "profesional" SIN sede (pendiente)
create function crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into usuarios (id, correo, nombre)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'nombre', new.email))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger al_crear_cuenta after insert on auth.users
  for each row execute function crear_perfil();

-- Cuentas que ya existían
insert into usuarios (id, correo, nombre)
select id, email, email from auth.users on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 3. FUNCIONES DE PERMISOS (usadas por las reglas RLS)
-- ---------------------------------------------------------------------
create function mi_rol() returns text
language sql stable security definer set search_path = public as $$
  select rol from usuarios where id = auth.uid() and activo
$$;
create function mi_sede() returns smallint
language sql stable security definer set search_path = public as $$
  select sede_id from usuarios where id = auth.uid() and activo
$$;
create function es_super() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(mi_rol() = 'superadmin', false)
$$;

-- ---------------------------------------------------------------------
-- 4. TALENTO HUMANO DE LAS SEDES (responsables de compromisos)
-- ---------------------------------------------------------------------
create table talento_humano (
  id bigint generated always as identity primary key,
  sede_id smallint not null references sedes,
  nombre text not null,
  profesion text not null,
  documento text,
  correo text,
  usuario_id uuid references usuarios on delete set null,
  activo boolean not null default true,
  creado timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5. CATÁLOGO DE ACTIVIDADES Y SERVICIOS
--    sede_id nulo = disponible en todas las sedes (solo superadmin)
-- ---------------------------------------------------------------------
create table actividades (
  id bigint generated always as identity primary key,
  sede_id smallint references sedes,
  nombre text not null,
  tipo text not null default 'actividad' check (tipo in ('actividad', 'servicio')),
  componente text not null
    check (componente in ('autonomia', 'cuidado', 'gestion_comunitaria')),
  dirigido_a text not null default 'ambos' check (dirigido_a in ('pcd', 'cuidador', 'ambos')),
  activa boolean not null default true,
  creado_por uuid default auth.uid(),
  creado timestamptz not null default now()
);
insert into actividades (nombre, tipo, componente, dirigido_a) values
  ('Valoración inicial interdisciplinaria', 'servicio', 'autonomia', 'ambos'),
  ('Sesión de habilidades para la vida diaria', 'actividad', 'autonomia', 'pcd'),
  ('Terapia ocupacional', 'servicio', 'autonomia', 'pcd'),
  ('Orientación vocacional y productiva', 'actividad', 'autonomia', 'ambos'),
  ('Respiro al cuidador', 'servicio', 'cuidado', 'cuidador'),
  ('Taller de autocuidado', 'actividad', 'cuidado', 'cuidador'),
  ('Apoyo psicosocial', 'servicio', 'cuidado', 'ambos'),
  ('Salida comunitaria', 'actividad', 'gestion_comunitaria', 'ambos'),
  ('Encuentro de redes de apoyo', 'actividad', 'gestion_comunitaria', 'ambos'),
  ('Taller de derechos e inclusión', 'actividad', 'gestion_comunitaria', 'ambos');

-- ---------------------------------------------------------------------
-- 6. BENEFICIARIOS = MÓDULO DE REGISTRO (una vez por persona)
--    tipo: pcd (persona con discapacidad) | cuidador
--    estado: activo | transito (remitido, en espera) | inactivo
--    Una persona = un documento = una sola sede a la vez.
-- ---------------------------------------------------------------------
create table beneficiarios (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('pcd', 'cuidador')),
  tipo_documento text not null default 'CC',
  documento text not null unique,
  nombres text not null,
  apellidos text not null,
  fecha_nacimiento date,
  sexo text,
  telefono text,
  direccion text,
  barrio text,
  sede_id smallint not null references sedes,
  estado text not null default 'activo' check (estado in ('activo', 'transito', 'inactivo')),
  motivo_estado text,
  fecha_estado timestamptz not null default now(),
  registrado_por uuid default auth.uid(),
  creado timestamptz not null default now()
);

-- Relación cuidador <-> persona con discapacidad (un cuidador puede cuidar a varios)
create table cuidador_pcd (
  cuidador_id bigint not null references beneficiarios on delete cascade,
  pcd_id bigint not null references beneficiarios on delete cascade,
  parentesco text,
  creado timestamptz not null default now(),
  primary key (cuidador_id, pcd_id)
);

-- Puede ver el detalle de atención: superadmin, o cualquier rol de la sede ACTUAL del beneficiario
create function puede_ver(b bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select es_super() or exists (
    select 1 from beneficiarios where id = b and sede_id = mi_sede()
  )
$$;
-- Puede registrar atención: además el beneficiario debe estar ACTIVO
create function puede_escribir(b bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select es_super() or exists (
    select 1 from beneficiarios where id = b and sede_id = mi_sede() and estado = 'activo'
  )
$$;

-- Validar tipos en la relación cuidador-pcd
create function validar_cuidador_pcd() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select tipo from beneficiarios where id = new.cuidador_id) <> 'cuidador'
     or (select tipo from beneficiarios where id = new.pcd_id) <> 'pcd' then
    raise exception 'La relación debe ser entre un cuidador y una persona con discapacidad';
  end if;
  return new;
end $$;
create trigger antes_cuidador_pcd before insert or update on cuidador_pcd
  for each row execute function validar_cuidador_pcd();

-- Sede y estado solo cambian por los flujos (remitir, inactivar); nunca editando a mano
create function proteger_beneficiario() returns trigger
language plpgsql set search_path = public as $$
begin
  if (new.sede_id <> old.sede_id or new.estado <> old.estado)
     and coalesce(current_setting('app.flujo', true), '') <> 'si'
     and not es_super() then
    raise exception 'La sede y el estado solo cambian con Remitir, Inactivar o Reactivar';
  end if;
  return new;
end $$;
create trigger antes_editar_beneficiario before update on beneficiarios
  for each row execute function proteger_beneficiario();

-- ---------------------------------------------------------------------
-- 7. CARACTERIZACIÓN (una vez por beneficiario; se puede actualizar)
--    Las preguntas viven en el código (lib/llegate/catalogos.js) para
--    poder ajustarlas durante la validación sin tocar la base de datos.
-- ---------------------------------------------------------------------
create table caracterizaciones (
  beneficiario_id bigint primary key references beneficiarios on delete cascade,
  respuestas jsonb not null default '{}',
  registrado_por uuid default auth.uid(),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 8. PLAN DE INTERVENCIÓN (historia dinámica de compromisos de autonomía)
-- ---------------------------------------------------------------------
create table planes (
  id bigint generated always as identity primary key,
  beneficiario_id bigint not null references beneficiarios on delete cascade,
  sede_id smallint not null references sedes,
  objetivo text not null,
  estado text not null default 'abierto' check (estado in ('abierto', 'cerrado')),
  fecha_inicio date not null default current_date,
  fecha_cierre date,
  motivo_cierre text,
  creado_por uuid default auth.uid(),
  creado timestamptz not null default now()
);
create unique index un_plan_abierto on planes (beneficiario_id) where estado = 'abierto';

-- Valoración por dominio (escala tipo Grupo de Washington, 1 a 4). Se repite en el tiempo.
create table plan_valoraciones (
  id bigint generated always as identity primary key,
  plan_id bigint not null references planes on delete cascade,
  dominio text not null,
  nivel smallint not null check (nivel between 1 and 4),
  observacion text,
  fecha date not null default current_date,
  registrado_por uuid default auth.uid(),
  creado timestamptz not null default now()
);

-- Compromisos: cada uno con un profesional responsable (talento humano)
create table compromisos (
  id bigint generated always as identity primary key,
  plan_id bigint not null references planes on delete cascade,
  dominio text not null,
  descripcion text not null,
  responsable_id bigint references talento_humano,
  fecha_meta date,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'en_proceso', 'cumplido', 'no_cumplido')),
  creado_por uuid default auth.uid(),
  creado timestamptz not null default now()
);

-- Evolución de cada compromiso (notas de seguimiento)
create table compromiso_seguimientos (
  id bigint generated always as identity primary key,
  compromiso_id bigint not null references compromisos on delete cascade,
  nota text not null,
  estado text check (estado in ('pendiente', 'en_proceso', 'cumplido', 'no_cumplido')),
  autor uuid default auth.uid(),
  creado timestamptz not null default now()
);

create function plan_benef(p bigint) returns bigint
language sql stable security definer set search_path = public as $$
  select beneficiario_id from planes where id = p
$$;
create function compromiso_benef(c bigint) returns bigint
language sql stable security definer set search_path = public as $$
  select p.beneficiario_id from compromisos k join planes p on p.id = k.plan_id where k.id = c
$$;

-- El plan nace en la sede actual del beneficiario
create function preparar_plan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.sede_id := (select sede_id from beneficiarios where id = new.beneficiario_id);
  return new;
end $$;
create trigger antes_crear_plan before insert on planes
  for each row execute function preparar_plan();

-- Un seguimiento con estado actualiza el estado del compromiso
create function aplicar_seguimiento() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.estado is not null then
    update compromisos set estado = new.estado where id = new.compromiso_id;
  end if;
  return new;
end $$;
create trigger despues_seguimiento after insert on compromiso_seguimientos
  for each row execute function aplicar_seguimiento();

-- ---------------------------------------------------------------------
-- 9. ATENCIONES = REGISTRO DE ACTIVIDADES (formularios)
--    compromiso_id es OPCIONAL: no toda actividad cumple el plan.
-- ---------------------------------------------------------------------
create table atenciones (
  id bigint generated always as identity primary key,
  beneficiario_id bigint not null references beneficiarios on delete cascade,
  actividad_id bigint not null references actividades,
  sede_id smallint not null references sedes,
  fecha date not null default current_date,
  compromiso_id bigint references compromisos on delete set null,
  observaciones text,
  profesional uuid default auth.uid(),
  creado timestamptz not null default now()
);

create function preparar_atencion() returns trigger
language plpgsql security definer set search_path = public as $$
declare a actividades;
begin
  new.sede_id := (select sede_id from beneficiarios where id = new.beneficiario_id);
  select * into a from actividades where id = new.actividad_id;
  if not a.activa or (a.sede_id is not null and a.sede_id <> new.sede_id) then
    raise exception 'La actividad no está disponible en esta sede';
  end if;
  if new.compromiso_id is not null and compromiso_benef(new.compromiso_id) <> new.beneficiario_id then
    raise exception 'El compromiso no pertenece a este beneficiario';
  end if;
  return new;
end $$;
create trigger antes_crear_atencion before insert on atenciones
  for each row execute function preparar_atencion();

-- ---------------------------------------------------------------------
-- 10. REMISIONES (beneficiarios en tránsito entre sedes)
-- ---------------------------------------------------------------------
create table remisiones (
  id bigint generated always as identity primary key,
  beneficiario_id bigint not null references beneficiarios on delete cascade,
  sede_origen smallint not null references sedes,
  sede_destino smallint not null references sedes,
  motivo text not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aceptada', 'rechazada')),
  nota_respuesta text,
  creado_por uuid default auth.uid(),
  creado timestamptz not null default now(),
  respondido_por uuid,
  respondido timestamptz
);
create unique index un_remision_pendiente on remisiones (beneficiario_id) where estado = 'pendiente';

-- ---------------------------------------------------------------------
-- 11. FLUJOS (funciones que cambian sede/estado con sus reglas)
-- ---------------------------------------------------------------------
-- Buscar un documento en TODAS las sedes (antes de registrar)
create function buscar_documento(p_documento text)
returns table (id bigint, tipo text, nombre text, sede text, estado text)
language sql stable security definer set search_path = public as $$
  select b.id, b.tipo, b.nombres || ' ' || b.apellidos, s.nombre, b.estado
  from beneficiarios b join sedes s on s.id = b.sede_id
  where mi_rol() is not null and b.documento = trim(p_documento)
$$;

create function remitir(p_beneficiario bigint, p_destino smallint, p_motivo text)
returns void language plpgsql security definer set search_path = public as $$
declare b beneficiarios;
begin
  select * into b from beneficiarios where id = p_beneficiario;
  if b.id is null then raise exception 'Beneficiario no encontrado'; end if;
  if not (es_super() or (mi_rol() = 'admin_sede' and mi_sede() = b.sede_id)) then
    raise exception 'Solo el administrador de la sede actual puede remitir';
  end if;
  if b.estado <> 'activo' then raise exception 'Solo se remiten beneficiarios activos'; end if;
  if p_destino = b.sede_id then raise exception 'La sede destino debe ser diferente'; end if;
  if coalesce(trim(p_motivo), '') = '' then raise exception 'Escriba el motivo de la remisión'; end if;

  insert into remisiones (beneficiario_id, sede_origen, sede_destino, motivo)
  values (b.id, b.sede_id, p_destino, p_motivo);
  perform set_config('app.flujo', 'si', true);
  update beneficiarios set estado = 'transito', motivo_estado = p_motivo, fecha_estado = now()
  where id = b.id;
end $$;

create function responder_remision(p_remision bigint, p_aceptar boolean, p_nota text)
returns void language plpgsql security definer set search_path = public as $$
declare r remisiones;
begin
  select * into r from remisiones where id = p_remision;
  if r.id is null or r.estado <> 'pendiente' then raise exception 'La remisión no está pendiente'; end if;
  if not (es_super() or (mi_rol() = 'admin_sede' and mi_sede() = r.sede_destino)) then
    raise exception 'Solo el administrador de la sede destino puede responder';
  end if;

  update remisiones set
    estado = case when p_aceptar then 'aceptada' else 'rechazada' end,
    nota_respuesta = p_nota, respondido_por = auth.uid(), respondido = now()
  where id = r.id;
  perform set_config('app.flujo', 'si', true);
  update beneficiarios set
    sede_id = case when p_aceptar then r.sede_destino else r.sede_origen end,
    estado = 'activo',
    motivo_estado = case when p_aceptar then 'Remisión aceptada' else 'Remisión rechazada: ' || coalesce(p_nota, '') end,
    fecha_estado = now()
  where id = r.beneficiario_id;
end $$;

create function cambiar_estado(p_beneficiario bigint, p_estado text, p_motivo text)
returns void language plpgsql security definer set search_path = public as $$
declare b beneficiarios;
begin
  select * into b from beneficiarios where id = p_beneficiario;
  if b.id is null then raise exception 'Beneficiario no encontrado'; end if;
  if not (es_super() or (mi_rol() = 'admin_sede' and mi_sede() = b.sede_id)) then
    raise exception 'Solo el administrador de la sede puede cambiar el estado';
  end if;
  if b.estado = 'transito' then raise exception 'Está en tránsito: primero se responde la remisión'; end if;
  if p_estado not in ('activo', 'inactivo') then raise exception 'Estado no válido'; end if;
  if coalesce(trim(p_motivo), '') = '' then raise exception 'Escriba el motivo'; end if;

  perform set_config('app.flujo', 'si', true);
  update beneficiarios set estado = p_estado, motivo_estado = p_motivo, fecha_estado = now()
  where id = b.id;
end $$;

-- ---------------------------------------------------------------------
-- 12. VISTAS: beneficiarios en tránsito e inactivos
-- ---------------------------------------------------------------------
create view beneficiarios_transito with (security_invoker = true) as
  select b.id, b.tipo, b.documento, b.nombres, b.apellidos, r.id as remision_id,
         r.sede_origen, r.sede_destino, r.motivo, r.creado as remitido
  from beneficiarios b join remisiones r on r.beneficiario_id = b.id and r.estado = 'pendiente';

create view beneficiarios_inactivos with (security_invoker = true) as
  select id, tipo, documento, nombres, apellidos, sede_id, motivo_estado, fecha_estado
  from beneficiarios where estado = 'inactivo';

-- ---------------------------------------------------------------------
-- 13. BITÁCORA DE AUDITORÍA (quién cambió qué y cuándo)
-- ---------------------------------------------------------------------
create table bitacora (
  id bigint generated always as identity primary key,
  tabla text not null,
  accion text not null,
  registro text,
  usuario uuid default auth.uid(),
  datos jsonb,
  creado timestamptz not null default now()
);

create function registrar_bitacora() returns trigger
language plpgsql security definer set search_path = public as $$
declare fila jsonb;
begin
  fila := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  insert into bitacora (tabla, accion, registro, datos)
  values (tg_table_name, tg_op, coalesce(fila->>'id', fila->>'beneficiario_id'), fila);
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['usuarios', 'talento_humano', 'actividades', 'beneficiarios',
    'cuidador_pcd', 'caracterizaciones', 'planes', 'plan_valoraciones', 'compromisos',
    'compromiso_seguimientos', 'atenciones', 'remisiones']
  loop
    execute format('create trigger bitacora_%1$s after insert or update or delete on %1$I
                    for each row execute function registrar_bitacora()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 14. REGLAS DE ACCESO (RLS)
-- ---------------------------------------------------------------------
alter table sedes enable row level security;
alter table usuarios enable row level security;
alter table talento_humano enable row level security;
alter table actividades enable row level security;
alter table beneficiarios enable row level security;
alter table cuidador_pcd enable row level security;
alter table caracterizaciones enable row level security;
alter table planes enable row level security;
alter table plan_valoraciones enable row level security;
alter table compromisos enable row level security;
alter table compromiso_seguimientos enable row level security;
alter table atenciones enable row level security;
alter table remisiones enable row level security;
alter table bitacora enable row level security;

-- Sedes: todos leen; solo superadmin edita
create policy sedes_leer on sedes for select to authenticated using (true);
create policy sedes_editar on sedes for all to authenticated using (es_super()) with check (es_super());

-- Usuarios: cada uno se ve; el admin ve y asigna los de su sede y los pendientes
create policy usuarios_leer on usuarios for select to authenticated using (
  id = auth.uid() or es_super()
  or (mi_rol() = 'admin_sede' and (sede_id = mi_sede() or sede_id is null)));
create policy usuarios_editar on usuarios for update to authenticated using (
  es_super() or (mi_rol() = 'admin_sede' and id <> auth.uid() and (sede_id = mi_sede() or sede_id is null))
) with check (
  es_super() or (sede_id = mi_sede() and rol = 'profesional'));

-- Talento humano: todos leen (nombres de responsables); admin edita el de su sede
create policy th_leer on talento_humano for select to authenticated using (mi_rol() is not null);
create policy th_crear on talento_humano for insert to authenticated with check (
  es_super() or (mi_rol() = 'admin_sede' and sede_id = mi_sede()));
create policy th_editar on talento_humano for update to authenticated using (
  es_super() or (mi_rol() = 'admin_sede' and sede_id = mi_sede())
) with check (es_super() or sede_id = mi_sede());

-- Actividades: todos leen el catálogo; admin crea/edita las de su sede; superadmin todas
create policy act_leer on actividades for select to authenticated using (mi_rol() is not null);
create policy act_crear on actividades for insert to authenticated with check (
  es_super() or (mi_rol() = 'admin_sede' and sede_id = mi_sede()));
create policy act_editar on actividades for update to authenticated using (
  es_super() or (mi_rol() = 'admin_sede' and sede_id = mi_sede())
) with check (es_super() or sede_id = mi_sede());

-- Beneficiarios: la sede ve los suyos; el admin ve la vinculación de todas las sedes
create policy ben_leer on beneficiarios for select to authenticated using (
  es_super() or sede_id = mi_sede() or mi_rol() = 'admin_sede');
create policy ben_crear on beneficiarios for insert to authenticated with check (
  (es_super() or sede_id = mi_sede()) and estado = 'activo');
create policy ben_editar on beneficiarios for update to authenticated using (
  es_super() or (sede_id = mi_sede() and estado = 'activo'));
create policy ben_borrar on beneficiarios for delete to authenticated using (es_super());

create policy cp_leer on cuidador_pcd for select to authenticated using (
  puede_ver(cuidador_id) or puede_ver(pcd_id));
create policy cp_crear on cuidador_pcd for insert to authenticated with check (
  puede_escribir(cuidador_id) or puede_escribir(pcd_id));
create policy cp_borrar on cuidador_pcd for delete to authenticated using (
  puede_escribir(cuidador_id) or puede_escribir(pcd_id));

-- Detalle de la atención: solo la sede ACTUAL del beneficiario (y superadmin)
create policy car_leer on caracterizaciones for select to authenticated using (puede_ver(beneficiario_id));
create policy car_crear on caracterizaciones for insert to authenticated with check (puede_escribir(beneficiario_id));
create policy car_editar on caracterizaciones for update to authenticated using (puede_escribir(beneficiario_id));

create policy plan_leer on planes for select to authenticated using (puede_ver(beneficiario_id));
create policy plan_crear on planes for insert to authenticated with check (puede_escribir(beneficiario_id));
create policy plan_editar on planes for update to authenticated using (puede_escribir(beneficiario_id));

create policy val_leer on plan_valoraciones for select to authenticated using (puede_ver(plan_benef(plan_id)));
create policy val_crear on plan_valoraciones for insert to authenticated with check (puede_escribir(plan_benef(plan_id)));

create policy com_leer on compromisos for select to authenticated using (puede_ver(plan_benef(plan_id)));
create policy com_crear on compromisos for insert to authenticated with check (puede_escribir(plan_benef(plan_id)));
create policy com_editar on compromisos for update to authenticated using (puede_escribir(plan_benef(plan_id)));

create policy seg_leer on compromiso_seguimientos for select to authenticated using (puede_ver(compromiso_benef(compromiso_id)));
create policy seg_crear on compromiso_seguimientos for insert to authenticated with check (puede_escribir(compromiso_benef(compromiso_id)));

create policy at_leer on atenciones for select to authenticated using (puede_ver(beneficiario_id));
create policy at_crear on atenciones for insert to authenticated with check (puede_escribir(beneficiario_id));
create policy at_editar on atenciones for update to authenticated using (puede_escribir(beneficiario_id));

-- Remisiones: las ven la sede origen y la destino; se crean/responden solo con las funciones
create policy rem_leer on remisiones for select to authenticated using (
  es_super() or sede_origen = mi_sede() or sede_destino = mi_sede());

-- Bitácora: solo superadmin
create policy bit_leer on bitacora for select to authenticated using (es_super());

-- ---------------------------------------------------------------------
-- 15. TU CUENTA COMO SUPERADMINISTRADOR (cambia el correo y ejecuta)
-- ---------------------------------------------------------------------
-- update usuarios set rol = 'superadmin' where correo = 'TU_CORREO@dominio.com';
