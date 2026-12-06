\set ON_ERROR_STOP 0
insert into auth.users (id,email) values
 ('00000000-0000-0000-0000-000000000001','super@x'),('00000000-0000-0000-0000-000000000002','adm1@x'),
 ('00000000-0000-0000-0000-000000000003','adm2@x'),('00000000-0000-0000-0000-000000000004','pro1@x'),
 ('00000000-0000-0000-0000-000000000005','pro2@x'),('00000000-0000-0000-0000-000000000006','pend@x');
update usuarios set rol='superadmin' where correo='super@x';
update usuarios set rol='admin_sede', sede_id=1 where correo='adm1@x';
update usuarios set rol='admin_sede', sede_id=2 where correo='adm2@x';
update usuarios set sede_id=1 where correo='pro1@x';
insert into talento_humano (sede_id,nombre,profesion) values (1,'Ana','Psicóloga');
set role authenticated;
-- admin2 asigna al profesional pendiente pro2 a su sede
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000003';
update usuarios set sede_id=2 where correo='pro2@x';
select 'admin2 ve usuarios', count(*) from usuarios;
-- pro1 registra
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000004';
insert into beneficiarios (tipo,documento,nombres,apellidos,sede_id) values ('pcd','111','Luis','Pérez',1),('cuidador','222','Marta','Gómez',1);
insert into beneficiarios (tipo,documento,nombres,apellidos,sede_id) values ('pcd','333','X','Y',2); -- debe fallar
insert into cuidador_pcd values ((select id from beneficiarios where documento='222'),(select id from beneficiarios where documento='111'),'Madre');
insert into caracterizaciones (beneficiario_id,respuestas) values ((select id from beneficiarios where documento='111'),'{"a":1}');
insert into planes (beneficiario_id,objetivo) values ((select id from beneficiarios where documento='111'),'Mejorar autonomía');
insert into plan_valoraciones (plan_id,dominio,nivel) values ((select max(id) from planes),'autocuidado',3);
insert into compromisos (plan_id,dominio,descripcion,responsable_id) values ((select max(id) from planes),'autocuidado','Vestirse solo',1);
insert into compromiso_seguimientos (compromiso_id,nota,estado) values ((select max(id) from compromisos),'Avanza','en_proceso');
insert into atenciones (beneficiario_id,actividad_id,compromiso_id) values ((select id from beneficiarios where documento='111'),2,(select max(id) from compromisos));
update beneficiarios set sede_id=2 where documento='111'; -- debe fallar
select 'buscar', * from buscar_documento('111');
select 'estado compromiso', estado from compromisos;
-- pro2 no ve
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000005';
select 'pro2 ve benef', count(*) from beneficiarios;
-- admin2 ve vinculacion pero no detalle
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000003';
select 'adm2 benef', count(*) from beneficiarios; select 'adm2 caract', count(*) from caracterizaciones;
-- pro1 intenta remitir: falla
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000004';
select remitir((select id from beneficiarios where documento='111'),2::smallint,'Cambio de domicilio');
-- admin1 remite
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
select remitir((select id from beneficiarios where documento='111'),2::smallint,'Cambio de domicilio');
select 'transito', count(*) from beneficiarios_transito;
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000004';
insert into atenciones (beneficiario_id,actividad_id) values ((select id from beneficiarios where documento='111'),2); -- debe fallar (standby)
-- admin2 acepta
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000003';
select responder_remision((select max(id) from remisiones), true, 'Bienvenido');
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000005';
select 'pro2 ve historial', (select count(*) from atenciones), (select count(*) from compromisos), (select count(*) from caracterizaciones);
insert into atenciones (beneficiario_id,actividad_id) values ((select id from beneficiarios where documento='111'),8);
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000004';
select 'pro1 ya no ve', count(*) from atenciones;
-- inactivar por admin2
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000003';
select cambiar_estado((select id from beneficiarios where documento='111'),'inactivo','Retiro voluntario');
select 'inactivos', count(*) from beneficiarios_inactivos;
-- pendiente no ve nada
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000006';
select 'pend', count(*) from beneficiarios, buscar_documento('111');
reset role;
select 'bitacora', tabla, accion from bitacora order by id;
