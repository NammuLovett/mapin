-- Prueba de humo de check_in() contra una base con el esquema y seed.sql cargados.
-- En Supabase local: supabase db reset && psql "$DB_URL" -f supabase/tests/check_in_smoke.sql
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', false);

select 'bad token', public.check_in('murallas-reales','qr','nope');
select 'qr ok', public.check_in('murallas-reales','qr',(select token from place_qr_tokens t join places p on p.id=t.place_id where p.slug='murallas-reales'));
select 'repeat', public.check_in('murallas-reales','qr',(select token from place_qr_tokens t join places p on p.id=t.place_id where p.slug='murallas-reales'));
select 'gps far', public.check_in('plaza-de-africa','gps',null,35.90,-5.314);
select 'gps ok', public.check_in('plaza-de-africa','gps',null,35.8894,-5.3141);
select 'honor monument', public.check_in('catedral','honor');
select 'honor custom', public.check_in('te-moruno','honor');
select 'event not live', public.check_in('evento-ejemplo-revellin','gps',null,35.8879,-5.3188);
select public.check_in('santuario-de-africa','gps',null,35.8897,-5.3133);
select public.check_in('catedral','gps',null,35.8889,-5.3127);
select 'complete centro', public.check_in('museo-del-revellin','gps',null,35.8883,-5.3193);
select 'level up', public.check_in('fortaleza-del-hacho','gps',null,35.8968,-5.2862);
select * from my_check_ins;
