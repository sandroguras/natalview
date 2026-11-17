create table people (user_id text primary key references "user" (id) on delete cascade, data text not null, version integer not null, updated_at timestamptz not null default now())
