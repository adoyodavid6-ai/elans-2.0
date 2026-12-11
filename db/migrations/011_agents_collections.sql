-- Elans Agent Kit + Collections & Receivables agent (D-051).

-- Everything the collections agent does or learns about an invoice: proposed and sent reminders, promises to pay,
-- disputes, escalations to a person and customer replies. One row per event; the agent reads this history before
-- it acts so it never contacts a customer too often or ignores a promise.
create table if not exists collection_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  engine_instance_id uuid not null references engine_instances(id) on delete cascade,
  receivable_id uuid not null references recon_receivables(id) on delete cascade,
  run_id uuid references runs(id) on delete set null,
  kind text not null check (kind in ('reminder_proposed','reminder_sent','reminder_rejected','promise','dispute','paid_claim','reply','escalated','note')),
  stage text check (stage in ('friendly','firm','final')),
  body text,
  promise_date date,
  promise_amount numeric(14,2),
  meta jsonb not null default '{}',
  -- clock_timestamp, not now(): events written in one transaction keep their real order
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists collection_events_receivable on collection_events (receivable_id, created_at desc);

alter table collection_events enable row level security;
alter table collection_events force row level security;
drop policy if exists tenant_isolation on collection_events;
create policy tenant_isolation on collection_events using (tenant_id = app_tenant()) with check (tenant_id = app_tenant());

-- The scheduled job runs without a tenant; this lists the live collections agents across tenants (system only).
create or replace function collections_instances()
returns table (id uuid, tenant_id uuid) language plpgsql stable security definer set search_path = public as $$
begin
  if not app_is_system() then raise exception 'not permitted'; end if;
  return query select e.id, e.tenant_id from engine_instances e join tenants t on t.id = e.tenant_id
    where e.solution_slug = 'collections-receivables' and e.status in ('proving','live') and not e.kill_switch and not t.kill_switch;
end $$;
