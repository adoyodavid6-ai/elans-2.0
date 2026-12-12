import Link from "next/link";
import { portal } from "@/lib/portal";
import { getCatalogue } from "@/lib/content";
import { formatMoney } from "@/lib/core/money";
import { submitWork } from "@/app/portal/actions";
import { WORK_STATUS, type WorkStatus } from "@/lib/work";
import { Badge, PageTitle, Panel, Table } from "@/components/app/AppShell";
import { Field, Input, Select, SubmitButton, Textarea } from "@/components/app/Form";

export const metadata = { title: "Work requests" };

type Row = { id: string; number: string; title: string; status: WorkStatus; setup_amount: number | null; currency: string; updated_at: Date; target_date: string | null };

export default async function PortalWork() {
  const c = await portal();
  const [rows, cat] = await Promise.all([
    c.db((tx) => tx<Row[]>`select id, number, title, status, setup_amount, currency, updated_at, target_date::text from work_orders order by updated_at desc`),
    getCatalogue(),
  ]);
  const yours = rows.filter((r) => WORK_STATUS[r.status].owner === "client");
  return (
    <>
      <PageTitle title="Work requests" description="Ask us for new work, see quotes and progress, and accept finished work. Every piece of work is paid in two parts: a 35% deposit before we start and the 65% balance when you accept the finished work." />
      {yours.length > 0 && (
        <Panel title={<span className="flex items-center gap-2">Waiting for you <Badge tone="warn">{yours.length}</Badge></span>} className="mb-6">
          <ul className="divide-y divide-line">
            {yours.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div><Link href={`/portal/work/${r.id}`} className="font-semibold text-heading hover:underline">{r.title}</Link><p className="text-xs text-muted">{r.number}</p></div>
                <Link href={`/portal/work/${r.id}`} className="inline-flex h-9 items-center rounded-lg bg-brown px-3 text-sm font-semibold text-white">{WORK_STATUS[r.status].client}</Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <Panel title="Your work">
          <Table head={["Request", "Status", "Set-up", "Target", ""]} empty="No requests yet. Use the form to ask for your first piece of work." label="Work requests">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-3"><Link href={`/portal/work/${r.id}`} className="font-semibold text-heading hover:underline">{r.title}</Link><p className="text-xs text-muted">{r.number}</p></td>
                <td className="px-3 py-3"><Badge tone={WORK_STATUS[r.status].tone}>{WORK_STATUS[r.status].client}</Badge></td>
                <td className="px-3 py-3 font-mono">{r.setup_amount != null ? formatMoney(Number(r.setup_amount), r.currency) : <span className="text-muted">to be quoted</span>}</td>
                <td className="px-3 py-3">{r.target_date ?? "—"}</td>
                <td className="px-3 py-3 text-right"><Link href={`/portal/work/${r.id}`} className="text-sm text-copper-ink underline">Open</Link></td>
              </tr>
            ))}
          </Table>
        </Panel>
        <Panel title="Request new work">
          <form id="new" action={submitWork} className="space-y-3">
            <Field label="What do you need? *"><Input name="title" required minLength={3} maxLength={200} placeholder="e.g. Automate supplier invoice approvals" /></Field>
            <Field label="Describe it *" hint="The problem, the systems involved and what good looks like."><Textarea name="description" required minLength={10} rows={5} /></Field>
            <Field label="Related solution (optional)">
              <Select name="solution" defaultValue=""><option value="">Not sure / custom</option>{cat.solutions.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Priority"><Select name="priority" defaultValue="normal">{["low", "normal", "high", "urgent"].map((p) => <option key={p}>{p}</option>)}</Select></Field>
              <Field label="Needed by"><Input name="desired" type="date" /></Field>
            </div>
            <SubmitButton className="h-10 w-full" pendingText="Submitting…">Submit request</SubmitButton>
            <p className="text-xs text-muted">Free to submit. We reply with a quote; nothing is charged until you accept it.</p>
          </form>
        </Panel>
      </div>
    </>
  );
}
