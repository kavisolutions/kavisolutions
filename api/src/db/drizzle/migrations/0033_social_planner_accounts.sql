-- Target scheduled content at named account groups. An empty array means every
-- connected account for the platform (the "All accounts" option).
alter table social_series
  add column if not exists connection_ids text[] not null default '{}';

alter table social_festivals
  add column if not exists connection_ids text[] not null default '{}';

alter table social_calendar
  add column if not exists connection_ids text[] not null default '{}';
