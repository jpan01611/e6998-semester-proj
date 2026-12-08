create extension if not exists pg_trgm;

do $$
declare
  extension_schema text;
begin
  select n.nspname into strict extension_schema
  from pg_catalog.pg_extension e
  join pg_catalog.pg_namespace n on n.oid = e.extnamespace
  where e.extname = 'pg_trgm';

  execute format('create index if not exists lol_report_profiles_email_trgm_idx on public.profiles using gin (email %I.gin_trgm_ops)', extension_schema);
  execute format('create index if not exists lol_report_profiles_first_name_trgm_idx on public.profiles using gin (first_name %I.gin_trgm_ops)', extension_schema);
  execute format('create index if not exists lol_report_profiles_last_name_trgm_idx on public.profiles using gin (last_name %I.gin_trgm_ops)', extension_schema);
end;
$$;
