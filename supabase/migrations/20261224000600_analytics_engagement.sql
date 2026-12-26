-- Engagement rate is filled in by the database whenever it is left empty, so rows written by any
-- client (the app, imports, SQL) get the same calculation: (likes + comments + shares + saves) / reach.
create or replace function public.fill_engagement_rate()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.engagement_rate is null and coalesce(new.reach, 0) > 0 then
    new.engagement_rate := least(
      1000,
      round(((coalesce(new.likes, 0) + coalesce(new.comments, 0) + coalesce(new.shares, 0) + coalesce(new.saves, 0))::numeric
             / new.reach) * 100, 2)
    );
  end if;
  return new;
end;
$$;

create trigger content_analytics_engagement
  before insert or update on public.content_analytics
  for each row execute function public.fill_engagement_rate();
