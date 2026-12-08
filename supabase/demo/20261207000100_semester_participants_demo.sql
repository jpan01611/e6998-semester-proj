-- Optional migration for the Fall 2026 meeting. Run in the demonstration project
-- after 20261207000000_semester_participants.sql. It leaves source records intact.
-- To remove after the meeting, run these statements in one transaction:
-- drop function public.lol_report_semester_participants(timestamptz, timestamptz);
-- alter function public.lol_report_semester_participants_live(timestamptz, timestamptz)
--   rename to lol_report_semester_participants;
-- drop table public.lol_report_meeting_participants;

begin;

do $$
begin
  if (select count(*) from public.studies
      where coalesce(start_datetime_utc, created_datetime_utc) >= '2026-09-01T04:00:00Z'::timestamptz
        and coalesce(start_datetime_utc, created_datetime_utc) < '2027-01-01T05:00:00Z'::timestamptz) < 5 then
    raise exception 'The demo requires at least five Fall 2026 studies.';
  end if;
end;
$$;

create table public.lol_report_meeting_participants (
  participant_number integer primary key,
  undergraduate_status text check (undergraduate_status in ('current', 'former', 'never')),
  review_rank integer not null unique
);

insert into public.lol_report_meeting_participants (participant_number, undergraduate_status, review_rank)
select participant_number, undergraduate_status, row_number() over (order by random())::integer
from (values (1, 'current'), (2, 'former'), (3, null), (4, null),
             (5, 'former'), (6, 'current'), (7, 'never'), (8, null))
  as examples(participant_number, undergraduate_status);

alter table public.lol_report_meeting_participants enable row level security;
revoke all on public.lol_report_meeting_participants from public, anon, authenticated;
grant select on public.lol_report_meeting_participants to authenticated;
create policy "Superadmins can read the meeting examples"
  on public.lol_report_meeting_participants for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_superadmin));

alter function public.lol_report_semester_participants(timestamptz, timestamptz)
  rename to lol_report_semester_participants_live;

create function public.lol_report_semester_participants(semester_start timestamptz, semester_end timestamptz)
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with live as materialized (
    select public.lol_report_semester_participants_live(semester_start, semester_end) as report
  ), recent_studies as (
    select study, position
    from live cross join lateral jsonb_array_elements(report -> 'studies') with ordinality as s(study, position)
    where semester_start = '2026-09-01T04:00:00Z'::timestamptz
      and semester_end = '2027-01-01T05:00:00Z'::timestamptz
    order by position desc limit 6
  ), studies as (
    select (study ->> 'id')::bigint as id, row_number() over (order by position) as sequence
    from recent_studies
  ), examples as (
    select p.participant_number, p.undergraduate_status, s.id, s.sequence,
      (p.review_rank <= 3 or (p.review_rank = 4 and s.sequence <= 2)
        or (p.review_rank = 5 and s.sequence = 3)) as flagged
    from public.lol_report_meeting_participants p cross join studies s
    where (select count(*) from studies) >= 5
  ), synthetic as (
    select jsonb_build_object(
      'profile_id', 'synthetic-meeting-' || participant_number,
      'first_name', 'Synthetic participant', 'last_name', chr(64 + participant_number),
      'email', null, 'undergraduate_status', undergraduate_status,
      'activity', jsonb_agg(jsonb_build_object(
        'study_id', id, 'seen', 20,
        'liked', case when flagged and participant_number % 2 = 0 then 0
                      when flagged then 20 else 5 + participant_number end,
        'median_next_ms', case when flagged then 650 + sequence * 40 else 2800 + participant_number * 180 end,
        'median_like_ms', case when flagged and participant_number % 2 = 0 then null
                               when flagged then 400 else 1600 + sequence * 100 end
      ) order by sequence)
    ) as participant
    from examples group by participant_number, undergraduate_status
  )
  select jsonb_set(report, '{participants}', (report -> 'participants') ||
    coalesce((select jsonb_agg(participant) from synthetic), '[]'::jsonb))
  from live;
$$;

revoke execute on function public.lol_report_semester_participants(timestamptz, timestamptz) from public, anon;
grant execute on function public.lol_report_semester_participants(timestamptz, timestamptz) to authenticated;

commit;
