-- One row per user who has a Stripe customer: the plan as Stripe last told us (kept current by the webhook and by syncCustomer).
create table billing (user_id text primary key references "user" (id) on delete cascade, customer_id text not null unique, subscription_id text, status text not null default 'none', period_end timestamptz, cancel_at_period_end boolean not null default false, updated_at timestamptz not null default now());
-- How many readings a user has started on a UTC day.
create table reading_usage (user_id text not null references "user" (id) on delete cascade, day date not null, count integer not null, primary key (user_id, day));
