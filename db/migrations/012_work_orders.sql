-- Client work orders (D-059). Every piece of client work, whether submitted by the client in the portal or
-- opened by staff, runs through one lifecycle. Payment rule, enforced here and not only in the UI:
--   * a 35% deposit of the set-up amount is invoiced when the quote is accepted, and work cannot start
--     until that deposit invoice is paid;
--   * the remaining 65% is invoiced when the client accepts the completed work, and the work order closes
--     when that balance invoice is paid.
-- Work orders live in the client's tenant, so the client sees its own through row-level security. Staff
-- reach them across tenants only through the security-definer functions below.

create sequence if not exists work_order_seq start 1001;

create table if not exists work_orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  number text not null unique,
  title text not null,
  description text not null default '',
  solution_slug text,
  source text not null default 'portal' check (source in ('portal','staff')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'submitted' check (status in (
    'submitted','reviewing','quoted','awaiting_deposit','ready','in_progress','client_review',
    'awaiting_balance','closed','on_hold','declined','cancelled')),
  hold_from text,
  setup_amount numeric(14,2),
  monthly_amount numeric(14,2),
  currency char(3) not null default 'KES',
  deposit_pct numeric(5,2) not null default 35 check (deposit_pct = 35),
  deposit_amount numeric(14,2),
  balance_amount numeric(14,2),
  scope text,
  deposit_invoice_id uuid references invoices(id) on delete set null,
  balance_invoice_id uuid references invoices(id) on delete set null,
  assigned_to text,
  desired_date date,
  target_date date,
  submitted_label text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  quoted_at timestamptz,
  accepted_at timestamptz,
  deposit_paid_at timestamptz,
  started_at timestamptz,
  review_at timestamptz,
  completed_at timestamptz,
  closed_at timestamptz
);
create index if not exists work_orders_tenant on work_orders (tenant_id, status, created_at desc);

create table if not exists work_order_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  work_order_id uuid not null references work_orders(id) on delete cascade,
  kind text not null check (kind in ('status','note','message','payment','task')),
  visibility text not null default 'client' check (visibility in ('client','internal')),
  body text not null,
  actor_label text not null,
  created_at timestamptz not null default now()
);
create index if not exists work_order_events_wo on work_order_events (work_order_id, created_at);

create table if not exists work_order_tasks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  work_order_id uuid not null references work_orders(id) on delete cascade,
  title text not null,
  done boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

alter table work_orders enable row level security;
alter table work_orders force row level security;
alter table work_order_events enable row level security;
alter table work_order_events force row level security;
alter table work_order_tasks enable row level security;
alter table work_order_tasks force row level security;
drop policy if exists client_read on work_orders;
drop policy if exists client_read on work_order_events;
drop policy if exists client_read on work_order_tasks;
-- Clients read their own work; every change goes through the functions below.
create policy client_read on work_orders for select using (tenant_id = app_tenant() or app_is_system());
create policy client_read on work_order_events for select using ((tenant_id = app_tenant() and visibility = 'client') or app_is_system());
create policy client_read on work_order_tasks for select using (tenant_id = app_tenant() or app_is_system());
drop policy if exists system_write on work_orders;
drop policy if exists system_write on work_order_events;
drop policy if exists system_write on work_order_tasks;
create policy system_write on work_orders for all using (app_is_system()) with check (app_is_system());
create policy system_write on work_order_events for all using (app_is_system()) with check (app_is_system());
create policy system_write on work_order_tasks for all using (app_is_system()) with check (app_is_system());

create or replace function wo_is_staff() returns boolean language sql stable as $$
  select coalesce(app_staff_role(), '') in ('super_admin','admin')
$$;

-- Issues the deposit or balance invoice for a work order. The amount is always computed from the work order,
-- never passed in, and each invoice is issued at most once.
create or replace function wo_issue_invoice(p_wo uuid, p_kind text, p_actor text)
returns uuid language plpgsql security definer set search_path = public as $$
declare w work_orders; v_id uuid; v_number text; v_amount numeric; v_desc text; v_due date;
begin
  select * into w from work_orders where id = p_wo for update;
  if w.id is null then raise exception 'unknown work order'; end if;
  if not (wo_is_staff() or w.tenant_id = app_tenant() or app_is_system()) then raise exception 'not permitted'; end if;
  if p_kind = 'deposit' then
    if w.deposit_invoice_id is not null then return w.deposit_invoice_id; end if;
    if w.status <> 'awaiting_deposit' then raise exception 'the deposit is invoiced when the quote is accepted'; end if;
    v_amount := w.deposit_amount; v_due := current_date + 7;
    v_desc := w.number || ' · ' || w.title || ' · 35% deposit, due before work starts';
  elsif p_kind = 'balance' then
    if w.balance_invoice_id is not null then return w.balance_invoice_id; end if;
    if w.status <> 'awaiting_balance' then raise exception 'the balance is invoiced when the client accepts the completed work'; end if;
    v_amount := w.balance_amount; v_due := current_date + 14;
    v_desc := w.number || ' · ' || w.title || ' · 65% balance, due on completion';
  else raise exception 'unknown invoice kind'; end if;
  if v_amount is null or v_amount <= 0 then raise exception 'no amount to invoice'; end if;
  v_number := 'ELN-' || to_char(current_date, 'YYYY') || '-' || nextval('invoice_number_seq');
  insert into invoices (tenant_id, number, status, amount, currency, lines, due_date)
    values (w.tenant_id, v_number, 'issued', v_amount, w.currency,
            jsonb_build_array(jsonb_build_object('description', left(v_desc, 300), 'amount', v_amount)), v_due)
    returning id into v_id;
  if p_kind = 'deposit' then update work_orders set deposit_invoice_id = v_id where id = w.id;
  else update work_orders set balance_invoice_id = v_id where id = w.id; end if;
  insert into work_order_events (tenant_id, work_order_id, kind, body, actor_label)
    values (w.tenant_id, w.id, 'payment', case when p_kind = 'deposit' then 'Deposit invoice ' else 'Balance invoice ' end || v_number
            || ' issued for ' || w.currency || ' ' || to_char(v_amount, 'FM999,999,999,990') || ', due ' || to_char(v_due, 'DD Mon YYYY') || '.', p_actor);
  insert into audit_log (tenant_id, actor_label, action, entity, entity_id, meta)
    values (w.tenant_id, p_actor, 'invoice.issued', 'invoice', v_id::text, jsonb_build_object('number', v_number, 'amount', v_amount, 'workOrder', w.number, 'kind', p_kind));
  return v_id;
end $$;

create or replace function wo_log(w work_orders, p_kind text, p_body text, p_actor text, p_visibility text default 'client')
returns void language sql security definer set search_path = public as $$
  insert into work_order_events (tenant_id, work_order_id, kind, visibility, body, actor_label)
  values (w.tenant_id, w.id, p_kind, p_visibility, left(p_body, 4000), p_actor)
$$;

-- When an invoice is paid (by M-Pesa, card or marked paid by the super admin), the work order moves on.
create or replace function wo_on_invoice_paid() returns trigger language plpgsql security definer set search_path = public as $$
declare w work_orders;
begin
  if new.status = 'paid' and old.status is distinct from 'paid' then
    for w in select * from work_orders where deposit_invoice_id = new.id and deposit_paid_at is null loop
      update work_orders set deposit_paid_at = now(), updated_at = now(),
        status = case when status = 'awaiting_deposit' then 'ready' else status end,
        hold_from = case when status = 'on_hold' and hold_from = 'awaiting_deposit' then 'ready' else hold_from end
        where id = w.id;
      perform wo_log(w, 'payment', 'Deposit received (' || new.number || '). Work can start.', 'Elans billing');
    end loop;
    for w in select * from work_orders where balance_invoice_id = new.id and closed_at is null loop
      update work_orders set closed_at = now(), updated_at = now(), status = 'closed' where id = w.id;
      perform wo_log(w, 'payment', 'Balance received (' || new.number || '). Work order closed. Thank you.', 'Elans billing');
    end loop;
  elsif old.status = 'paid' and new.status <> 'paid' then
    -- An invoice reopened or voided by the super admin: a deposit that no longer counts blocks a start that has not happened.
    for w in select * from work_orders where deposit_invoice_id = new.id and status = 'ready' loop
      update work_orders set deposit_paid_at = null, status = 'awaiting_deposit', updated_at = now() where id = w.id;
      perform wo_log(w, 'payment', 'Deposit invoice ' || new.number || ' is no longer marked paid. Work waits for the deposit.', 'Elans billing');
    end loop;
    for w in select * from work_orders where balance_invoice_id = new.id and status = 'closed' loop
      update work_orders set closed_at = null, status = 'awaiting_balance', updated_at = now() where id = w.id;
      perform wo_log(w, 'payment', 'Balance invoice ' || new.number || ' is no longer marked paid. Work order reopened.', 'Elans billing');
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists invoices_work_orders on invoices;
create trigger invoices_work_orders after update of status on invoices for each row execute function wo_on_invoice_paid();

-- ───────────── Staff ─────────────

create or replace function ops_work_queue()
returns table (id uuid, tenant_id uuid, tenant_name text, number text, title text, solution_slug text, source text, priority text,
               status text, hold_from text, setup_amount numeric, deposit_amount numeric, balance_amount numeric, currency char(3),
               deposit_status text, balance_status text, assigned_to text, desired_date date, target_date date,
               created_at timestamptz, updated_at timestamptz, started_at timestamptz, closed_at timestamptz, tasks_total int, tasks_done int)
language sql stable security definer set search_path = public as $$
  select w.id, w.tenant_id, t.name, w.number, w.title, w.solution_slug, w.source, w.priority, w.status, w.hold_from,
    w.setup_amount, w.deposit_amount, w.balance_amount, w.currency,
    case when di.id is null then null when di.status = 'issued' and di.due_date < current_date then 'overdue' else di.status end,
    case when bi.id is null then null when bi.status = 'issued' and bi.due_date < current_date then 'overdue' else bi.status end,
    w.assigned_to, w.desired_date, w.target_date, w.created_at, w.updated_at, w.started_at, w.closed_at,
    (select count(*)::int from work_order_tasks k where k.work_order_id = w.id),
    (select count(*)::int from work_order_tasks k where k.work_order_id = w.id and k.done)
  from work_orders w join tenants t on t.id = w.tenant_id
  left join invoices di on di.id = w.deposit_invoice_id
  left join invoices bi on bi.id = w.balance_invoice_id
  where wo_is_staff()
  order by w.updated_at desc
$$;

create or replace function ops_work_detail(p_id uuid)
returns table (id uuid, tenant_id uuid, tenant_name text, number text, title text, description text, solution_slug text, source text,
               priority text, status text, hold_from text, setup_amount numeric, monthly_amount numeric, currency char(3), deposit_amount numeric,
               balance_amount numeric, scope text, assigned_to text, desired_date date, target_date date, submitted_label text,
               created_at timestamptz, quoted_at timestamptz, accepted_at timestamptz, deposit_paid_at timestamptz, started_at timestamptz,
               review_at timestamptz, completed_at timestamptz, closed_at timestamptz,
               deposit_invoice text, deposit_status text, deposit_due date, balance_invoice text, balance_status text, balance_due date)
language sql stable security definer set search_path = public as $$
  select w.id, w.tenant_id, t.name, w.number, w.title, w.description, w.solution_slug, w.source, w.priority, w.status, w.hold_from,
    w.setup_amount, w.monthly_amount, w.currency, w.deposit_amount, w.balance_amount, w.scope, w.assigned_to, w.desired_date, w.target_date,
    w.submitted_label, w.created_at, w.quoted_at, w.accepted_at, w.deposit_paid_at, w.started_at, w.review_at, w.completed_at, w.closed_at,
    di.number, case when di.status = 'issued' and di.due_date < current_date then 'overdue' else di.status end, di.due_date,
    bi.number, case when bi.status = 'issued' and bi.due_date < current_date then 'overdue' else bi.status end, bi.due_date
  from work_orders w join tenants t on t.id = w.tenant_id
  left join invoices di on di.id = w.deposit_invoice_id
  left join invoices bi on bi.id = w.balance_invoice_id
  where w.id = p_id and wo_is_staff()
$$;

create or replace function ops_work_events(p_id uuid)
returns table (id uuid, kind text, visibility text, body text, actor_label text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select e.id, e.kind, e.visibility, e.body, e.actor_label, e.created_at from work_order_events e
  where e.work_order_id = p_id and wo_is_staff() order by e.created_at desc
$$;

create or replace function ops_work_tasks(p_id uuid)
returns table (id uuid, title text, done boolean, sort int)
language sql stable security definer set search_path = public as $$
  select k.id, k.title, k.done, k.sort from work_order_tasks k where k.work_order_id = p_id and wo_is_staff() order by k.sort, k.created_at
$$;

create or replace function ops_work_create(p_tenant uuid, p_title text, p_description text, p_solution text, p_priority text,
                                           p_desired date, p_actor text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_currency char(3); w work_orders;
begin
  if not wo_is_staff() then raise exception 'not permitted'; end if;
  if length(trim(coalesce(p_title, ''))) < 3 then raise exception 'give the work a title'; end if;
  select currency into v_currency from tenants where id = p_tenant and kind in ('client','partner','demo');
  if v_currency is null then raise exception 'unknown client'; end if;
  insert into work_orders (tenant_id, number, title, description, solution_slug, source, priority, desired_date, currency, submitted_label)
    values (p_tenant, 'WO-' || to_char(current_date, 'YYYY') || '-' || nextval('work_order_seq'), left(trim(p_title), 200),
            left(coalesce(p_description, ''), 6000), nullif(p_solution, ''),
            'staff', case when p_priority in ('low','normal','high','urgent') then p_priority else 'normal' end, p_desired, v_currency, p_actor)
    returning * into w;
  perform wo_log(w, 'status', 'Work order opened by Elans.', p_actor);
  insert into audit_log (tenant_id, actor_label, action, entity, entity_id) values (p_tenant, p_actor, 'work_order.created', 'work_order', w.id::text);
  return w.id;
end $$;

-- Every staff change to a work order. p_args carries the fields an action needs.
create or replace function ops_work_action(p_id uuid, p_action text, p_args jsonb, p_actor text)
returns text language plpgsql security definer set search_path = public as $$
declare
  w work_orders;
  v_super boolean := coalesce(app_staff_role(), '') = 'super_admin';
  v_note text := nullif(trim(coalesce(p_args->>'note', '')), '');
  v_amount numeric; v_monthly numeric; v_dep numeric; v_paid boolean; v_inv text; v_count int;
begin
  if not wo_is_staff() then raise exception 'not permitted'; end if;
  select * into w from work_orders where id = p_id for update;
  if w.id is null then raise exception 'unknown work order'; end if;

  if p_action = 'review' then
    if w.status <> 'submitted' then raise exception 'only a new submission can be taken into review'; end if;
    update work_orders set status = 'reviewing', updated_at = now() where id = w.id;
    perform wo_log(w, 'status', coalesce(v_note, 'We are reviewing your request and will send a quote.'), p_actor);

  elsif p_action = 'quote' then
    if w.status not in ('submitted','reviewing','quoted') then raise exception 'the price is fixed once the quote is accepted'; end if;
    v_amount := round((p_args->>'setup')::numeric, 0);
    v_monthly := nullif(round(coalesce(nullif(p_args->>'monthly', ''), '0')::numeric, 0), 0);
    if v_amount is null or v_amount <= 0 then raise exception 'enter a set-up amount above zero'; end if;
    v_dep := round(v_amount * 0.35, 0);
    update work_orders set status = 'quoted', setup_amount = v_amount, monthly_amount = v_monthly, deposit_amount = v_dep,
      balance_amount = v_amount - v_dep, scope = coalesce(nullif(p_args->>'scope', ''), scope),
      target_date = coalesce(nullif(p_args->>'target', '')::date, target_date), quoted_at = now(), updated_at = now() where id = w.id;
    perform wo_log(w, 'status', 'Quote sent: set-up ' || w.currency || ' ' || to_char(v_amount, 'FM999,999,999,990')
      || '. A 35% deposit (' || w.currency || ' ' || to_char(v_dep, 'FM999,999,999,990') || ') is due before work starts and the balance ('
      || w.currency || ' ' || to_char(v_amount - v_dep, 'FM999,999,999,990') || ') on completion.'
      || case when v_monthly is not null then ' Monthly run fee ' || w.currency || ' ' || to_char(v_monthly, 'FM999,999,999,990') || ' after go-live.' else '' end, p_actor);

  elsif p_action = 'accept_quote' then
    if w.status <> 'quoted' then raise exception 'there is no quote waiting for acceptance'; end if;
    if v_note is null then raise exception 'say how the client accepted (for example, by email on a date)'; end if;
    update work_orders set status = 'awaiting_deposit', accepted_at = now(), updated_at = now() where id = w.id;
    perform wo_log(w, 'status', 'Quote accepted on the client''s behalf: ' || v_note, p_actor);
    perform wo_issue_invoice(w.id, 'deposit', p_actor);

  elsif p_action = 'start' then
    if w.status <> 'ready' then
      if w.status = 'awaiting_deposit' then raise exception 'work cannot start until the 35%% deposit is paid'; end if;
      raise exception 'work can start only once the deposit is paid';
    end if;
    update work_orders set status = 'in_progress', started_at = coalesce(started_at, now()), updated_at = now() where id = w.id;
    perform wo_log(w, 'status', coalesce(v_note, 'Work has started.'), p_actor);

  elsif p_action = 'submit_review' then
    if w.status <> 'in_progress' then raise exception 'only work in progress can be sent for client review'; end if;
    update work_orders set status = 'client_review', review_at = now(), updated_at = now() where id = w.id;
    perform wo_log(w, 'status', coalesce(v_note, 'The work is ready for your review. Please accept it or tell us what to change.'), p_actor);

  elsif p_action = 'rework' then
    if w.status <> 'client_review' then raise exception 'only work in client review can go back for changes'; end if;
    update work_orders set status = 'in_progress', updated_at = now() where id = w.id;
    perform wo_log(w, 'status', coalesce(v_note, 'Back in progress for changes.'), p_actor);

  elsif p_action = 'accept_completion' then
    if w.status <> 'client_review' then raise exception 'the work must be in client review first'; end if;
    if v_note is null then raise exception 'say how the client accepted the work'; end if;
    update work_orders set status = 'awaiting_balance', completed_at = now(), updated_at = now() where id = w.id;
    perform wo_log(w, 'status', 'Completed work accepted on the client''s behalf: ' || v_note, p_actor);
    perform wo_issue_invoice(w.id, 'balance', p_actor);

  elsif p_action = 'hold' then
    if w.status in ('on_hold','closed','declined','cancelled') then raise exception 'this work order cannot be put on hold'; end if;
    update work_orders set hold_from = status, status = 'on_hold', updated_at = now() where id = w.id;
    perform wo_log(w, 'status', 'On hold' || coalesce(': ' || v_note, '.'), p_actor);

  elsif p_action = 'resume' then
    if w.status <> 'on_hold' then raise exception 'this work order is not on hold'; end if;
    update work_orders set status = coalesce(hold_from, 'reviewing'), hold_from = null, updated_at = now() where id = w.id;
    perform wo_log(w, 'status', 'Resumed' || coalesce(': ' || v_note, '.'), p_actor);

  elsif p_action = 'decline' then
    if w.status not in ('submitted','reviewing','quoted') then raise exception 'only work that has not been accepted can be declined'; end if;
    if v_note is null then raise exception 'give the client a reason'; end if;
    update work_orders set status = 'declined', updated_at = now() where id = w.id;
    perform wo_log(w, 'status', 'We cannot take this on: ' || v_note, p_actor);

  elsif p_action = 'cancel' then
    if w.status in ('closed','declined','cancelled') then raise exception 'this work order is already finished'; end if;
    if v_note is null then raise exception 'give a reason for cancelling'; end if;
    v_paid := w.deposit_paid_at is not null;
    if v_paid and not v_super then raise exception 'a work order with a paid deposit can only be cancelled by the super admin'; end if;
    -- An unpaid deposit or balance invoice is voided with it.
    update invoices set status = 'void' where id in (w.deposit_invoice_id, w.balance_invoice_id) and status = 'issued';
    get diagnostics v_count = row_count;
    v_inv := case when v_count > 0 then 'voided' end;
    update work_orders set status = 'cancelled', updated_at = now() where id = w.id;
    perform wo_log(w, 'status', 'Cancelled: ' || v_note || case when v_inv is not null then ' Unpaid invoice voided.' else '' end, p_actor);

  elsif p_action = 'assign' then
    update work_orders set assigned_to = nullif(left(trim(coalesce(p_args->>'assignee', '')), 120), ''), updated_at = now() where id = w.id;
    perform wo_log(w, 'note', 'Assigned to ' || coalesce(nullif(trim(p_args->>'assignee'), ''), 'nobody') || '.', p_actor, 'internal');

  elsif p_action = 'details' then
    update work_orders set
      priority = case when p_args->>'priority' in ('low','normal','high','urgent') then p_args->>'priority' else priority end,
      target_date = case when p_args ? 'target' then nullif(p_args->>'target', '')::date else target_date end,
      title = coalesce(nullif(left(trim(coalesce(p_args->>'title', '')), 200), ''), title),
      updated_at = now() where id = w.id;
    perform wo_log(w, 'note', 'Details updated.', p_actor, 'internal');

  elsif p_action = 'note' then
    if v_note is null then raise exception 'write a note'; end if;
    perform wo_log(w, 'note', v_note, p_actor, 'internal');

  elsif p_action = 'message' then
    if v_note is null then raise exception 'write a message'; end if;
    perform wo_log(w, 'message', v_note, p_actor, 'client');

  elsif p_action = 'add_task' then
    if length(trim(coalesce(p_args->>'title', ''))) < 2 then raise exception 'give the task a name'; end if;
    insert into work_order_tasks (tenant_id, work_order_id, title, sort)
      values (w.tenant_id, w.id, left(trim(p_args->>'title'), 200), coalesce((select max(sort) + 1 from work_order_tasks where work_order_id = w.id), 0));

  elsif p_action = 'toggle_task' then
    update work_order_tasks set done = not done where id = (p_args->>'task')::uuid and work_order_id = w.id;

  elsif p_action = 'remove_task' then
    delete from work_order_tasks where id = (p_args->>'task')::uuid and work_order_id = w.id;

  else raise exception 'unknown action'; end if;

  if p_action not in ('note','add_task','toggle_task','remove_task') then
    insert into audit_log (tenant_id, actor_label, action, entity, entity_id) values (w.tenant_id, p_actor, 'work_order.' || p_action, 'work_order', w.id::text);
  end if;
  return (select status from work_orders where id = w.id);
end $$;

-- ───────────── Client portal ─────────────

create or replace function portal_work_submit(p_title text, p_description text, p_solution text, p_priority text, p_desired date, p_actor text)
returns uuid language plpgsql security definer set search_path = public as $$
declare w work_orders; v_tenant uuid := app_tenant(); v_currency char(3);
begin
  if v_tenant is null or not exists (select 1 from memberships where tenant_id = v_tenant and user_id = app_user() and role <> 'viewer') then
    raise exception 'not permitted';
  end if;
  if length(trim(coalesce(p_title, ''))) < 3 or length(trim(coalesce(p_description, ''))) < 10 then
    raise exception 'add a short title and describe the work';
  end if;
  select currency into v_currency from tenants where id = v_tenant;
  insert into work_orders (tenant_id, number, title, description, solution_slug, source, priority, desired_date, currency, submitted_label)
    values (v_tenant, 'WO-' || to_char(current_date, 'YYYY') || '-' || nextval('work_order_seq'), left(trim(p_title), 200),
            left(trim(p_description), 6000), nullif(p_solution, ''), 'portal',
            case when p_priority in ('low','normal','high','urgent') then p_priority else 'normal' end, p_desired, coalesce(v_currency, 'KES'), p_actor)
    returning * into w;
  perform wo_log(w, 'status', 'Request submitted.', p_actor);
  insert into audit_log (tenant_id, actor_label, action, entity, entity_id) values (v_tenant, p_actor, 'work_order.submitted', 'work_order', w.id::text);
  return w.id;
end $$;

create or replace function portal_work_action(p_id uuid, p_action text, p_note text, p_actor text)
returns text language plpgsql security definer set search_path = public as $$
declare w work_orders; v_role text; v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  select * into w from work_orders where id = p_id and tenant_id = app_tenant() for update;
  if w.id is null then raise exception 'unknown work order'; end if;
  select role into v_role from memberships where tenant_id = w.tenant_id and user_id = app_user();
  if v_role is null or v_role = 'viewer' then raise exception 'not permitted'; end if;

  if p_action in ('accept_quote','accept_completion') and v_role not in ('owner','admin','approver') then
    raise exception 'only an owner, admin or approver can accept on behalf of your business';
  end if;

  if p_action = 'accept_quote' then
    if w.status <> 'quoted' then raise exception 'there is no quote waiting for you'; end if;
    update work_orders set status = 'awaiting_deposit', accepted_at = now(), updated_at = now() where id = w.id;
    perform wo_log(w, 'status', 'Quote accepted.' || coalesce(' ' || v_note, ''), p_actor);
    perform wo_issue_invoice(w.id, 'deposit', p_actor);
  elsif p_action = 'question_quote' then
    if w.status <> 'quoted' then raise exception 'there is no quote waiting for you'; end if;
    if v_note is null then raise exception 'tell us what you would like changed'; end if;
    update work_orders set status = 'reviewing', updated_at = now() where id = w.id;
    perform wo_log(w, 'message', 'Changes asked to the quote: ' || v_note, p_actor);
  elsif p_action = 'accept_completion' then
    if w.status <> 'client_review' then raise exception 'nothing is waiting for your review'; end if;
    update work_orders set status = 'awaiting_balance', completed_at = now(), updated_at = now() where id = w.id;
    perform wo_log(w, 'status', 'Completed work accepted.' || coalesce(' ' || v_note, ''), p_actor);
    perform wo_issue_invoice(w.id, 'balance', p_actor);
  elsif p_action = 'request_changes' then
    if w.status <> 'client_review' then raise exception 'nothing is waiting for your review'; end if;
    if v_note is null then raise exception 'tell us what to change'; end if;
    update work_orders set status = 'in_progress', updated_at = now() where id = w.id;
    perform wo_log(w, 'message', 'Changes requested: ' || v_note, p_actor);
  elsif p_action = 'withdraw' then
    if w.status not in ('submitted','reviewing','quoted') then raise exception 'accepted work can only be cancelled by speaking to us'; end if;
    update work_orders set status = 'cancelled', updated_at = now() where id = w.id;
    perform wo_log(w, 'status', 'Withdrawn by the client.' || coalesce(' ' || v_note, ''), p_actor);
  elsif p_action = 'message' then
    if v_note is null then raise exception 'write a message'; end if;
    perform wo_log(w, 'message', v_note, p_actor);
    update work_orders set updated_at = now() where id = w.id;
  else raise exception 'unknown action'; end if;

  insert into audit_log (tenant_id, actor_label, action, entity, entity_id) values (w.tenant_id, p_actor, 'work_order.client_' || p_action, 'work_order', w.id::text);
  return (select status from work_orders where id = w.id);
end $$;
