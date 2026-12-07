-- =====================================================================
-- Centro Llégate · BORRAR DATOS DE PRUEBA
-- Quita todo lo creado por supabase-datos-prueba.sql y nada más:
--   beneficiarios con documento 90000…, talento y cuentas @llegate.test.
-- La bitácora conserva el registro de lo borrado (auditoría).
-- =====================================================================
begin;
-- planes, compromisos, seguimientos, caracterizaciones, actividades,
-- relaciones y remisiones se borran en cascada con el beneficiario
delete from beneficiarios where documento like '90000%';
delete from talento_humano where correo like '%@llegate.test';
-- borra las cuentas de los administradores de prueba (y su perfil en usuarios)
delete from auth.users where email like '%@llegate.test';
commit;
