alter table public.profiles
  add column undergraduate_status text
  check (undergraduate_status in ('current', 'former', 'never'));

comment on column public.profiles.undergraduate_status is
  'Current, former, or never an undergraduate. NULL means the status is unknown.';
