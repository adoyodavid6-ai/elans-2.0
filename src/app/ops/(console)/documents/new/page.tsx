import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { asStaff } from "@/lib/ops/data";
import { ensureDefaultTemplates, listTemplates } from "@/lib/documents/store";
import { prefill } from "@/lib/documents/prefill";
import { DOC_KINDS, type DocKind } from "@/lib/documents/types";
import { DocumentComposer } from "@/components/documents/DocumentComposer";
import { PageTitle } from "@/components/app/AppShell";
import { RecordPicker, type RecordGroup } from "@/components/documents/RecordPicker";

type Props = { searchParams: Promise<{ kind?: string; template?: string; from?: string }> };

export default async function NewDocument({ searchParams }: Props) {
  const sp = await searchParams;
  const u = await requireStaff();
  const kind: DocKind = DOC_KINDS.some((k) => k.key === sp.kind) ? (sp.kind as DocKind) : "quotation";
  const d = await asStaff(u, async (tx) => {
    await ensureDefaultTemplates(tx, u.email);
    const templates = await listTemplates(tx, kind);
    const tpl = templates.find((t) => t.id === sp.template) ?? templates.find((t) => t.is_default) ?? templates[0];
    const init = tpl ? await prefill(tx, kind, tpl.config, sp.from ?? null) : null;
    const kes = (n: number | null) => (n ? ` · KES ${Number(n).toLocaleString("en-KE")}` : "");
    const work = await tx<{ id: string; number: string; title: string; tenant_name: string; setup_amount: number | null; status: string }[]>`select id, number, title, tenant_name, setup_amount, status from ops_work_queue() order by updated_at desc limit 40`.catch(() => []);
    const invoices = await tx<{ id: string; number: string; tenant_name: string; amount: number; status: string }[]>`select id, number, tenant_name, amount, status from ops_invoice_queue() order by issued_at desc nulls last limit 40`.catch(() => []);
    const leads = await tx<{ id: string; name: string | null; organisation: string | null }[]>`select l.id, c.name, c.organisation from leads l join contacts c on c.id = l.contact_id order by l.created_at desc limit 40`.catch(() => []);
    const groups: RecordGroup[] = [
      { label: "Client work orders", options: work.map((w) => ({ value: `work:${w.id}`, label: `${w.number} · ${w.tenant_name} · ${w.title}${kes(w.setup_amount)}` })) },
      { label: "Invoices", options: invoices.map((i) => ({ value: `invoice:${i.id}`, label: `${i.number} · ${i.tenant_name}${kes(i.amount)} · ${i.status}` })) },
      { label: "Leads", options: leads.map((l) => ({ value: `lead:${l.id}`, label: [l.organisation, l.name].filter(Boolean).join(" · ") || "Unnamed lead" })) },
    ];
    return { templates, tpl, init, groups };
  });
  const label = DOC_KINDS.find((k) => k.key === kind)!.label;
  if (!d.tpl || !d.init) return <PageTitle title={`New ${label.toLowerCase()}`} description="No template exists for this type yet." />;
  return (
    <>
      <PageTitle crumbs={[{ href: "/ops/documents", label: "Documents" }]} title={`New ${label.toLowerCase()}`} description={d.init.sourceRef ? `Pre-filled from ${d.init.sourceRef.split(":")[0]} ${d.init.data.reference || d.init.title}. Check everything, then save or issue.` : "Fill in the details; the preview on the right shows the finished document."}
        actions={<span className="flex gap-2 text-sm">{DOC_KINDS.filter((k) => k.key !== kind).map((k) => <Link key={k.key} href={`/ops/documents/new?kind=${k.key}${sp.from ? `&from=${sp.from}` : ""}`} className="rounded-lg px-3 py-2 font-semibold text-copper-ink hover:bg-surface-2">New {k.label.toLowerCase()} instead</Link>)}</span>} />
      <div className="mb-4 max-w-2xl"><RecordPicker kind={kind} current={sp.from ?? null} groups={d.groups} /></div>
      <DocumentComposer key={sp.from ?? "blank"} id={null} kind={kind} templates={d.templates.map((t) => ({ id: t.id, name: t.name, is_default: t.is_default, config: t.config }))} initial={{ templateId: d.tpl.id, ...d.init }} />
    </>
  );
}
