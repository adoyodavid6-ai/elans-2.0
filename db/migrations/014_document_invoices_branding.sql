-- Invoices join quotations, contracts and receipts as a document type.
alter table doc_templates drop constraint if exists doc_templates_kind_check;
alter table doc_templates add constraint doc_templates_kind_check check (kind in ('quotation','contract','receipt','invoice'));
alter table issued_documents drop constraint if exists issued_documents_kind_check;
alter table issued_documents add constraint issued_documents_kind_check check (kind in ('quotation','contract','receipt','invoice'));

-- Rebrand: templates still on the old wine/teal palette move to midnight navy and teal, and the pink-tinted logo text goes.
update doc_templates
set config = jsonb_set(jsonb_set(config, '{branding,accent}', '"#0B1A33"'), '{branding,accent2}', '"#14B8A6"'),
    version = version + 1, updated_at = now(), updated_by = coalesce(updated_by, 'system')
where config->'branding'->>'accent' in ('#6A012A', '#6a012a');

-- Client contact for documents: the workspace's first owner/admin (staff only).
create or replace function ops_client_contact(p_tenant uuid)
returns table (name text, email text)
language sql stable security definer set search_path = public as $$
  select u.name, u.email from memberships m join users u on u.id = m.user_id
  where m.tenant_id = p_tenant and coalesce(app_staff_role(), '') <> '' and m.role in ('owner','admin','approver')
  order by case m.role when 'owner' then 0 when 'admin' then 1 else 2 end, m.created_at
  limit 1
$$;
