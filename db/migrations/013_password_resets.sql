-- One-time password reset links. Only the sha256 of the token is stored; links last one hour and work once.
-- Readable and writable only inside the auth module (system context).
create table if not exists password_resets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  ip text,
  created_at timestamptz not null default now()
);
create index if not exists password_resets_user on password_resets (user_id, created_at desc);
alter table password_resets enable row level security;
alter table password_resets force row level security;
drop policy if exists password_resets_system on password_resets;
create policy password_resets_system on password_resets using (app_is_system()) with check (app_is_system());
