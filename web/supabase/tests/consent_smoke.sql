-- Prueba de humo del consentimiento y del borrado de cuenta (tras migraciones y seed).
\set ON_ERROR_STOP 1
insert into auth.users (id) values ('22222222-2222-2222-2222-222222222222');
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select public.check_in('te-moruno', 'honor');
select 'sin consentimiento, sin analítica', count(*) = 0 from public.analytics_check_ins;
select public.set_consent('usage_profile', true, '2026-12-12');
select 'con consentimiento, cuenta', count(*) = 1 from public.analytics_check_ins;
select public.set_consent('usage_profile', false, '2026-12-12');
select 'revocado, deja de contar', count(*) = 0 from public.analytics_check_ins;
select 'estado actual', granted = false from public.my_consents;
select 'registro completo', count(*) = 2 from public.consents;
select public.delete_my_account();
select 'cuenta borrada en cascada',
  (select count(*) from auth.users where id = '22222222-2222-2222-2222-222222222222') = 0
  and (select count(*) from public.check_ins where user_id = '22222222-2222-2222-2222-222222222222') = 0
  and (select count(*) from public.consents where user_id = '22222222-2222-2222-2222-222222222222') = 0;
