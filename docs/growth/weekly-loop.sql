-- Rishte weekly loop, last 8 weeks (weeks start Monday, India time). Read-only.
-- Run on Daanyam's Supabase. Source of truth for totals; PostHog misses blocked browsers.
-- Link-preview bots are logged as share_opened, so they are filtered by user agent.
-- Opens include senders opening their own link: the table cannot tell them apart.
with weeks as (
  select generate_series(
    date_trunc('week', now() at time zone 'Asia/Kolkata') - interval '7 weeks',
    date_trunc('week', now() at time zone 'Asia/Kolkata'),
    interval '1 week') as week_start
), created as (
  select date_trunc('week', created_at at time zone 'Asia/Kolkata') w, count(*) n
  from rishte_share_links group by 1
), first_share as (
  select date_trunc('week', min(created_at) at time zone 'Asia/Kolkata') w, owner_user_id
  from rishte_share_links group by owner_user_id
), first_sharers as (
  select w, count(*) n from first_share group by 1
), opens as (
  select date_trunc('week', occurred_at at time zone 'Asia/Kolkata') w,
         count(*) n, count(distinct share_id) links
  from rishte_share_access_events
  where event_type = 'share_opened'
    and coalesce(user_agent, '') !~* '(facebookexternalhit|facebot|twitterbot|whatsapp|telegrambot|linkedinbot|slackbot|discordbot|pinterest|duckduckbot|applebot|baiduspider|bot|crawler|spider|preview|headless)'
  group by 1
)
select weeks.week_start::date,
       coalesce(created.n, 0) as shares_created,
       coalesce(opens.n, 0) as share_opens,
       coalesce(opens.links, 0) as links_opened,
       coalesce(first_sharers.n, 0) as first_time_sharers
from weeks
left join created on created.w = week_start
left join opens on opens.w = week_start
left join first_sharers on first_sharers.w = week_start
order by 1 desc;
