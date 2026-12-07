-- =====================================================================
-- Centro Llégate · DATOS DE PRUEBA (ficticios)
-- Ejecutar completo en Supabase > SQL Editor, DESPUÉS de supabase-llegate.sql.
-- Para borrarlos: supabase-borrar-datos-prueba.sql
--
-- Marcas para reconocerlos:
--   · Documentos de beneficiarios que empiezan por 90000
--   · Correos de talento humano y cuentas terminados en @llegate.test
--
-- Crea:
--   · 50 talento humano repartido en las 3 sedes
--   · 3 de ellos con cuenta de administrador (uno por sede)
--       admin.metropolitana@llegate.test · admin.ferrymovil@llegate.test · admin.sancamilo@llegate.test
--       Clave de las tres: Llegate2026
--   · 80 beneficiarios por sede (50 PcD + 30 cuidadores) = 240, cada cuidador relacionado con una PcD
--   · Caracterización para ~75 % de los beneficiarios
--   · 10 planes de intervención con valoraciones, compromisos y seguimientos
--   · 200 actividades repartidas al azar
--   · 5 personas en tránsito (remisión pendiente entre sedes)
-- =====================================================================

do $$
declare
  nombres_f text[] := array['María','Ana','Luz','Carmen','Rosa','Paola','Diana','Yolanda','Claudia','Sandra',
    'Liliana','Marta','Gloria','Adriana','Daniela','Valentina','Isabella','Camila','Sofía','Laura'];
  nombres_m text[] := array['José','Luis','Carlos','Jorge','Andrés','Juan','Miguel','Pedro','Rafael','Alberto',
    'Javier','Fernando','Ricardo','Eduardo','Santiago','Sebastián','Mateo','Samuel','David','Óscar'];
  apellidos text[] := array['Rodríguez','Martínez','Gómez','Pérez','Díaz','Hernández','García','López','Torres','Ramírez',
    'Castro','Ortiz','Barrios','De la Hoz','Charris','Polo','Ariza','Mendoza','Orozco','Pacheco',
    'Cantillo','Fontalvo','Pertuz','Escorcia','Villa','Rada','Palacio','Correa','Jiménez','Molina'];
  barrios text[] := array['Rebolo','La Chinita','Las Nieves','Carrizal','El Bosque','Las Malvinas','Santo Domingo',
    'La Paz','Me Quejo','Los Olivos','San Felipe','Las Flores','Siape','Barlovento','Villate','Lipaya'];
  profesiones text[] := array['Psicólogo(a)','Trabajador(a) social','Terapeuta ocupacional','Fisioterapeuta',
    'Fonoaudiólogo(a)','Educador(a) especial','Enfermero(a)','Auxiliar de enfermería',
    'Licenciado(a) en educación física','Nutricionista','Gestor(a) comunitario(a)'];
  slugs text[] := array['metropolitana','ferrymovil','sancamilo'];
  dominios_pcd text[] := array['ver','oir','caminar','cognicion','autocuidado','comunicacion'];
  dominios_cui text[] := array['salud_fisica','salud_emocional','descanso','red_apoyo','ingresos','saberes_cuidado'];
  metas jsonb := '{
    "ver": "Desplazarse con seguridad en espacios conocidos usando apoyos visuales",
    "oir": "Usar estrategias de comunicación con su familia y el equipo",
    "caminar": "Caminar trayectos cortos con su ayuda técnica sin acompañamiento",
    "cognicion": "Seguir una rutina diaria con agenda visual",
    "autocuidado": "Vestirse y asearse con mínima ayuda",
    "comunicacion": "Expresar necesidades básicas con su sistema de comunicación",
    "salud_fisica": "Asistir a controles médicos y prevenir lesiones al cuidar",
    "salud_emocional": "Participar en espacios de apoyo psicosocial",
    "descanso": "Contar con al menos dos espacios de respiro a la semana",
    "red_apoyo": "Identificar y activar dos personas de apoyo para el cuidado",
    "ingresos": "Iniciar una ruta de orientación productiva",
    "saberes_cuidado": "Aplicar técnicas seguras de movilización y cuidado"
  }';
  objetivos text[] := array['Fortalecer la autonomía en actividades de la vida diaria',
    'Mejorar la participación en el hogar y la comunidad',
    'Reducir la carga de cuidado y fortalecer el bienestar del cuidador',
    'Desarrollar habilidades de comunicación y relación social'];
  observaciones text[] := array['Participó activamente.','Asistió acompañado por su cuidador.',
    'Se observa avance respecto a la sesión anterior.','Requiere refuerzo en casa.',
    'Llegó tarde, se adaptó la actividad.','Buena disposición durante la sesión.', null, null];
  estados_c text[] := array['pendiente','en_proceso','en_proceso','cumplido','no_cumplido'];

  s smallint; i int; k int; uid uuid; bid bigint; pid bigint; cid bigint; aid bigint;
  doc bigint := 9000000000;
  admins uuid[] := array[null, null, null]::uuid[];
  pcds bigint[];
  es_mujer boolean; nom text; ape text; tipo text; dominios text[]; nivel int; d text;
  r record;

begin
  perform setseed(0.2026);
  perform set_config('app.flujo', 'si', true); -- permite cambiar estado/sede desde este script

  -- ---------------------------------------------------------------
  -- 1. Administradores de sede (cuenta de acceso + talento humano)
  -- ---------------------------------------------------------------
  for s in 1..3 loop
    uid := gen_random_uuid();
    nom := format('Coordinación %s', (select nombre from sedes where id = s));
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
      format('admin.%s@llegate.test', slugs[s]), extensions.crypt('Llegate2026', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('nombre', nom), now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text,
      jsonb_build_object('sub', uid::text, 'email', format('admin.%s@llegate.test', slugs[s]), 'email_verified', true),
      'email', now(), now(), now());
    update usuarios set rol = 'admin_sede', sede_id = s, nombre = nom where id = uid;
    insert into talento_humano (sede_id, nombre, profesion, correo, usuario_id)
    values (s, nom, 'Coordinador(a) de sede', format('admin.%s@llegate.test', slugs[s]), uid);
    admins[s] := uid;
  end loop;

  -- ---------------------------------------------------------------
  -- 2. Resto del talento humano (47 → total 50)
  -- ---------------------------------------------------------------
  for i in 1..47 loop
    s := (i % 3) + 1;
    es_mujer := random() < 0.6;
    nom := (case when es_mujer then nombres_f[1 + floor(random() * 20)::int] else nombres_m[1 + floor(random() * 20)::int] end)
      || ' ' || apellidos[1 + floor(random() * 30)::int] || ' ' || apellidos[1 + floor(random() * 30)::int];
    insert into talento_humano (sede_id, nombre, profesion, documento, correo)
    values (s, nom, profesiones[1 + floor(random() * array_length(profesiones, 1))::int],
      (1000000000 + floor(random() * 99999999))::text, format('profesional%s@llegate.test', i));
  end loop;

  -- ---------------------------------------------------------------
  -- 3. Beneficiarios: 50 PcD + 30 cuidadores por sede
  -- ---------------------------------------------------------------
  for s in 1..3 loop
    pcds := '{}';
    for i in 1..80 loop
      tipo := case when i <= 50 then 'pcd' else 'cuidador' end;
      es_mujer := case when tipo = 'cuidador' then random() < 0.8 else random() < 0.5 end;
      doc := doc + 1;
      insert into beneficiarios (tipo, tipo_documento, documento, nombres, apellidos, fecha_nacimiento, sexo,
        telefono, direccion, barrio, sede_id, registrado_por, creado)
      values (tipo,
        case when tipo = 'pcd' and random() < 0.2 then 'TI' else 'CC' end,
        doc::text,
        case when es_mujer then nombres_f[1 + floor(random() * 20)::int] else nombres_m[1 + floor(random() * 20)::int] end,
        apellidos[1 + floor(random() * 30)::int] || ' ' || apellidos[1 + floor(random() * 30)::int],
        current_date - ((case when tipo = 'pcd' then 6 + random() * 70 else 22 + random() * 50 end) * 365)::int,
        case when es_mujer then 'Femenino' else 'Masculino' end,
        '30' || (10000000 + floor(random() * 89999999))::text,
        format('Calle %s # %s-%s', 1 + floor(random() * 100)::int, 1 + floor(random() * 80)::int, 1 + floor(random() * 99)::int),
        barrios[1 + floor(random() * array_length(barrios, 1))::int],
        s, admins[s], now() - (random() * 180 || ' days')::interval)
      returning id into bid;

      if tipo = 'pcd' then
        pcds := pcds || bid;
      else
        -- cada cuidador cuida a una PcD de su misma sede
        insert into cuidador_pcd (cuidador_id, pcd_id, parentesco)
        values (bid, pcds[i - 50], (array['Madre','Padre','Hermano(a)','Hijo(a)','Abuelo(a)','Tío(a)','Pareja'])[1 + floor(random() * 7)::int]);
      end if;

      -- caracterización (~75 %)
      if random() < 0.75 then
        insert into caracterizaciones (beneficiario_id, respuestas, registrado_por)
        values (bid,
          jsonb_build_object(
            'escolaridad', (array['Ninguno','Primaria','Secundaria','Técnico/Tecnólogo','Universitario'])[1 + floor(random() * 5)::int],
            'salud', (array['Contributivo','Subsidiado','Subsidiado','Ninguna'])[1 + floor(random() * 4)::int],
            'estrato', (array['1','1','2','2','3'])[1 + floor(random() * 5)::int],
            'personas_hogar', 2 + floor(random() * 6)::int,
            'subsidio', (array['Sí','No'])[1 + floor(random() * 2)::int]
          ) || case when tipo = 'pcd' then jsonb_build_object(
            'discapacidad', jsonb_build_array((array['Física','Visual','Auditiva','Intelectual','Psicosocial','Múltiple'])[1 + floor(random() * 6)::int]),
            'certificado', (array['Sí','No','En trámite'])[1 + floor(random() * 3)::int],
            'requiere_cuidador', (array['Sí','No','A veces'])[1 + floor(random() * 3)::int],
            'ayudas', jsonb_build_array((array['Silla de ruedas','Bastón','Caminador','Audífonos','Ninguna'])[1 + floor(random() * 5)::int])
          ) else jsonb_build_object(
            'personas_cuida', 1 + floor(random() * 3)::int,
            'horas_cuidado', 4 + floor(random() * 16)::int,
            'remunerado', 'No',
            'ocupacion', (array['Ninguna','Trabajo informal','Hogar','Empleo formal'])[1 + floor(random() * 4)::int],
            'red_apoyo', (array['Sí','No','A veces'])[1 + floor(random() * 3)::int]
          ) end,
          admins[s]);
      end if;
    end loop;
  end loop;

  -- ---------------------------------------------------------------
  -- 4. 10 planes de intervención (con valoración, 3 compromisos y seguimientos)
  -- ---------------------------------------------------------------
  for r in
    select b.* from beneficiarios b join caracterizaciones c on c.beneficiario_id = b.id
    where b.documento like '90000%' order by random() limit 10
  loop
    insert into planes (beneficiario_id, sede_id, objetivo, fecha_inicio, creado_por)
    values (r.id, r.sede_id,
      case when r.tipo = 'cuidador' then objetivos[3] else objetivos[1 + floor(random() * 4)::int] end,
      current_date - (30 + floor(random() * 90))::int, admins[r.sede_id])
    returning id into pid;

    dominios := case when r.tipo = 'pcd' then dominios_pcd else dominios_cui end;
    foreach d in array dominios loop
      insert into plan_valoraciones (plan_id, dominio, nivel, fecha, registrado_por)
      values (pid, d, 1 + floor(random() * 4)::int, current_date - 30 - floor(random() * 60)::int, admins[r.sede_id]);
    end loop;

    for k in 1..3 loop
      d := dominios[1 + floor(random() * 6)::int];
      insert into compromisos (plan_id, dominio, descripcion, responsable_id, fecha_meta, creado_por)
      values (pid, d, metas->>d,
        (select id from talento_humano where sede_id = r.sede_id and usuario_id is null order by random() limit 1),
        current_date + (30 + floor(random() * 120))::int, admins[r.sede_id])
      returning id into cid;

      if random() < 0.7 then
        insert into compromiso_seguimientos (compromiso_id, nota, estado, autor)
        values (cid, 'Se revisan avances con la familia y se ajustan apoyos.',
          estados_c[1 + floor(random() * 5)::int], admins[r.sede_id]);
      end if;
    end loop;
  end loop;

  -- ---------------------------------------------------------------
  -- 5. 200 actividades al azar (algunas aportan a compromisos del plan)
  -- ---------------------------------------------------------------
  for i in 1..200 loop
    -- las primeras 40 van a personas con plan, para que el plan muestre avance
    select b.* into r from beneficiarios b
      where b.documento like '90000%'
        and (i > 40 or exists (select 1 from planes p where p.beneficiario_id = b.id))
      order by random() limit 1;
    select id into aid from actividades
      where activa and sede_id is null and dirigido_a in (r.tipo, 'ambos')
        and (i > 40 or componente = 'autonomia') order by random() limit 1;
    cid := null;
    if (select componente from actividades where id = aid) = 'autonomia' and (i <= 40 or random() < 0.6) then
      select k.id into cid from compromisos k join planes p on p.id = k.plan_id
        where p.beneficiario_id = r.id and p.estado = 'abierto' order by random() limit 1;
    end if;
    insert into atenciones (beneficiario_id, actividad_id, sede_id, fecha, compromiso_id, observaciones, profesional)
    values (r.id, aid, r.sede_id, current_date - floor(random() * 90)::int, cid,
      observaciones[1 + floor(random() * array_length(observaciones, 1))::int], admins[r.sede_id]);
  end loop;

  -- ---------------------------------------------------------------
  -- 6. 5 personas en tránsito (remisión pendiente)
  -- ---------------------------------------------------------------
  for r in
    select * from beneficiarios where documento like '90000%' and estado = 'activo' order by random() limit 5
  loop
    s := ((r.sede_id + floor(random() * 2)::int) % 3) + 1; -- otra sede distinta
    insert into remisiones (beneficiario_id, sede_origen, sede_destino, motivo, creado_por)
    values (r.id, r.sede_id, s,
      (array['Cambio de domicilio','Cercanía al lugar de trabajo del cuidador','Oferta de servicios de la otra sede'])[1 + floor(random() * 3)::int],
      admins[r.sede_id]);
    update beneficiarios set estado = 'transito', motivo_estado = 'Remisión a ' || (select nombre from sedes where id = s),
      fecha_estado = now() where id = r.id;
  end loop;
end $$;

-- Resumen de lo creado
select 'talento humano' as tabla, count(*) from talento_humano where correo like '%@llegate.test'
union all select 'administradores de sede', count(*) from usuarios where correo like '%@llegate.test'
union all select 'beneficiarios PcD', count(*) from beneficiarios where documento like '90000%' and tipo = 'pcd'
union all select 'beneficiarios cuidadores', count(*) from beneficiarios where documento like '90000%' and tipo = 'cuidador'
union all select 'caracterizaciones', count(*) from caracterizaciones c join beneficiarios b on b.id = c.beneficiario_id where b.documento like '90000%'
union all select 'planes', count(*) from planes p join beneficiarios b on b.id = p.beneficiario_id where b.documento like '90000%'
union all select 'compromisos', count(*) from compromisos k join planes p on p.id = k.plan_id join beneficiarios b on b.id = p.beneficiario_id where b.documento like '90000%'
union all select 'actividades registradas', count(*) from atenciones a join beneficiarios b on b.id = a.beneficiario_id where b.documento like '90000%'
union all select 'en tránsito', count(*) from beneficiarios where documento like '90000%' and estado = 'transito';
